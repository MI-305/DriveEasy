// UA-2.1 + UA-2.3: Saving bookings, and confirming them with an emailed code.
import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/app/lib/db";
import { sendBookingCode } from "@/app/lib/mailer";
import { safeEqual } from "@/app/lib/session";
import {
  CODE_MINUTES,
  MAX_CODE_ATTEMPTS,
  formatDay,
  holdsCar,
  overlaps,
  totalPrice,
} from "@/app/lib/booking-rules";

/** A booking as the pages see it (plain values only). */
export type Booking = {
  id: string;
  customerUsername: string;
  carId: string;
  carTitle: string;
  pickupDate: string; // YYYY-MM-DD
  returnDate: string;
  pickupLocation: string;
  dropoffLocation: string;
  dailyRate: number;
  totalPrice: number;
  paymentMethod: string | null;
  status: string; // Pending, Confirmed, Cancelled, Returned
  codeExpiresAt: string | null;
  confirmedAt: string | null;
  createdAt: string;
};

/** A problem the customer should see (car taken, dates clash...). */
export class BookingError extends Error {}

type BookingRow = Prisma.BookingGetPayload<{ include: { car: true } }>;

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    customerUsername: row.customerUsername,
    carId: row.carId,
    carTitle: `${row.car.year} ${row.car.make} ${row.car.model}`,
    pickupDate: formatDay(row.pickupDate),
    returnDate: formatDay(row.returnDate),
    pickupLocation: row.pickupLocation,
    dropoffLocation: row.dropoffLocation,
    dailyRate: Number(row.dailyRate.toString()),
    totalPrice: Number(row.totalPrice.toString()),
    paymentMethod: row.paymentMethod,
    status: row.status,
    codeExpiresAt: row.codeExpiresAt?.toISOString() ?? null,
    confirmedAt: row.confirmedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Locks the car's row until the transaction ends, so two customers can't book it at the same moment. */
const lockCar = (tx: Prisma.TransactionClient, carId: string) =>
  tx.$queryRaw`SELECT id FROM Car WHERE id = ${carId} FOR UPDATE`;

/** Throws if another booking already holds this car on any of these dates. */
async function assertCarFree(
  tx: Prisma.TransactionClient,
  carId: string,
  dates: { pickupDate: Date; returnDate: Date },
  now: Date,
  ignoreBookingId?: string,
) {
  const others = await tx.booking.findMany({
    where: {
      carId,
      status: { in: ["Pending", "Confirmed"] },
      ...(ignoreBookingId ? { id: { not: ignoreBookingId } } : {}),
    },
    select: { pickupDate: true, returnDate: true, status: true, codeExpiresAt: true },
  });
  if (others.some((other) => holdsCar(other, now) && overlaps(other, dates))) {
    throw new BookingError("This car is already booked for some of those dates. Please pick different dates.");
  }
}

// ---- UA-2.1: start a booking ----

/** Saves a "Pending" booking and returns the confirmation code to email. */
export async function createPendingBooking(input: {
  customerUsername: string;
  carId: string;
  pickupDate: Date;
  returnDate: Date;
  days: number;
  dropoffLocation: string;
}) {
  const now = new Date();
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

  const row = await db.$transaction(async (tx) => {
    await lockCar(tx, input.carId);

    const car = await tx.car.findUnique({ where: { id: input.carId } });
    if (!car || car.status !== "Available") throw new BookingError("Sorry, this car is no longer available.");

    await assertCarFree(tx, input.carId, input, now);

    const dailyRate = Number(car.dailyRate.toString());
    return tx.booking.create({
      data: {
        customerUsername: input.customerUsername,
        carId: input.carId,
        pickupDate: input.pickupDate,
        returnDate: input.returnDate,
        pickupLocation: car.pickupLocation,
        dropoffLocation: input.dropoffLocation,
        dailyRate,
        totalPrice: totalPrice(dailyRate, input.days),
        status: "Pending",
        confirmationCode: code,
        codeExpiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000),
      },
      include: { car: true },
    });
  });

  return { booking: toBooking(row), code };
}

/** Lets go of a pending booking (for example when the code email could not be sent). */
export async function cancelPendingBooking(bookingId: string) {
  await db.booking.updateMany({
    where: { id: bookingId, status: "Pending" },
    data: { status: "Cancelled", confirmationCode: null, codeExpiresAt: null },
  });
}

// ---- UA-2.3: email the code, then check it ----

/** Emails the code. In development it is also printed in the terminal, so booking can be tested without Gmail. */
export async function deliverBookingCode(booking: Booking, code: string) {
  const isDev = process.env.NODE_ENV !== "production";
  const customer = await db.customer.findUnique({
    where: { username: booking.customerUsername },
    select: { email: true, twoFactorEmail: true },
  });
  const email = customer?.email ?? customer?.twoFactorEmail ?? null;

  if (isDev) console.log(`[DEVELOPMENT] Booking code ${code} -> email: ${email ?? "none"}`);

  if (!email) {
    if (isDev) return;
    throw new BookingError("Add an email address to your account so we can send your booking code.");
  }

  const summary =
    `${booking.carTitle}, ${booking.pickupDate} to ${booking.returnDate}, ` +
    `picked up at ${booking.pickupLocation}. Total: $${booking.totalPrice.toFixed(2)}.`;
  try {
    await sendBookingCode(email, code, summary, CODE_MINUTES);
  } catch (error) {
    if (!isDev) throw error;
    console.error("[DEVELOPMENT] Could not email the booking code:", error);
  }
}

type ConfirmResult = { ok: true } | { ok: false; error: string };

/** Cancels a pending booking inside a transaction so its car shows up in the catalog again. */
const releaseBooking = (tx: Prisma.TransactionClient, bookingId: string) =>
  tx.booking.updateMany({
    where: { id: bookingId, status: "Pending" },
    data: { status: "Cancelled", confirmationCode: null, codeExpiresAt: null },
  });

const RELEASED_TOO_MANY =
  "Too many incorrect codes, so this booking was cancelled and the car is free again. Please book it again.";
const RELEASED_EXPIRED = "This code has expired, so this booking was cancelled. Please book the car again.";

/**
 * Checks the code the customer typed. A correct code turns the booking from Pending into Confirmed
 * and saves how they chose to pay (UI-2.1; Pay in Person unless they picked something else).
 */
export async function confirmBooking(
  bookingId: string,
  customerUsername: string,
  code: string,
  paymentMethod: string = "pay-in-person",
): Promise<ConfirmResult> {
  const now = new Date();

  return db.$transaction(async (tx): Promise<ConfirmResult> => {
    const booking = await tx.booking.findFirst({ where: { id: bookingId, customerUsername } });
    if (!booking) return { ok: false, error: "Booking not found." };
    if (booking.status === "Confirmed") return { ok: true };
    if (booking.status !== "Pending") return { ok: false, error: "This booking can no longer be confirmed." };
    // A booking that can't be confirmed any more is cancelled, so it stops holding the car.
    if (!booking.confirmationCode || !booking.codeExpiresAt || booking.codeExpiresAt <= now) {
      await releaseBooking(tx, booking.id);
      return { ok: false, error: RELEASED_EXPIRED };
    }
    if (booking.codeAttempts >= MAX_CODE_ATTEMPTS) {
      await releaseBooking(tx, booking.id);
      return { ok: false, error: RELEASED_TOO_MANY };
    }

    if (!safeEqual(code, booking.confirmationCode)) {
      const left = MAX_CODE_ATTEMPTS - booking.codeAttempts - 1;
      if (left <= 0) {
        // Last try used up: cancel now instead of holding the car until the code expires.
        await tx.booking.update({ where: { id: booking.id }, data: { codeAttempts: { increment: 1 } } });
        await releaseBooking(tx, booking.id);
        return { ok: false, error: RELEASED_TOO_MANY };
      }
      await tx.booking.update({ where: { id: booking.id }, data: { codeAttempts: { increment: 1 } } });
      return { ok: false, error: `That code is incorrect. ${left} ${left === 1 ? "try" : "tries"} left.` };
    }

    // Double-check nobody else confirmed the same dates in the meantime.
    await lockCar(tx, booking.carId);
    try {
      await assertCarFree(tx, booking.carId, booking, now, booking.id);
    } catch (error) {
      if (error instanceof BookingError) return { ok: false, error: error.message };
      throw error;
    }

    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "Confirmed",
        confirmedAt: now,
        confirmationCode: null,
        codeExpiresAt: null,
        paymentMethod, // UI-2.1: chosen on the same form as the code
      },
    });
    return { ok: true };
  });
}

/** One of this customer's bookings, or null. */
export async function readCustomerBooking(bookingId: string, customerUsername: string): Promise<Booking | null> {
  const row = await db.booking.findFirst({ where: { id: bookingId, customerUsername }, include: { car: true } });
  return row ? toBooking(row) : null;
}
