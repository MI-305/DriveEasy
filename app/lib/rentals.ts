// REP-1: rental history for staff, built on the Booking table.
import { db } from "@/app/lib/db";
import {
  customerRentalLabel,
  customerRentalStatus,
  dateColumnToString,
  daysBetween,
  daysOverdue,
  dueLabel,
  rentalStatus,
  timestampToLocalDate,
  todayLocal,
  type CustomerRentalStatus,
  type RentalStatus,
} from "@/app/lib/rental-status";

/** One row on the staff rental history page (plain values only). */
export type RentalRow = {
  id: string;
  carTitle: string;
  route: string; // "Downtown" or "Downtown → Airport"
  customer: string;
  pickupDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD (the booking's returnDate)
  returnedOn: string | null; // YYYY-MM-DD in Toronto time
  status: Exclude<RentalStatus, "upcoming">;
  detail: string; // "Due 3 days ago", "Returned Nov 14", ...
  daysLate: number;
  totalPrice: number;
};

// Late first (most overdue at the top), then rented (due soonest first), then returned (newest first).
const STATUS_ORDER = { late: 0, rented: 1, returned: 2 } as const;

/** Every booking that became a rental: confirmed (rented or late) or returned. */
export async function readRentalHistory(): Promise<RentalRow[]> {
  const today = todayLocal();
  const bookings = await db.booking.findMany({
    where: { status: { in: ["Confirmed", "Returned"] } },
    include: { car: { select: { year: true, make: true, model: true } } },
  });

  const rows: RentalRow[] = [];
  for (const b of bookings) {
    const pickupDate = dateColumnToString(b.pickupDate);
    const dueDate = dateColumnToString(b.returnDate);
    const returned = b.status === "Returned" || b.returnedAt !== null;
    const returnedOn = b.returnedAt ? timestampToLocalDate(b.returnedAt) : null;

    const status = rentalStatus(pickupDate, dueDate, returned, today);
    if (status === "upcoming") continue; // confirmed but not picked up yet

    rows.push({
      id: b.id,
      carTitle: `${b.car.year} ${b.car.make} ${b.car.model}`,
      route:
        b.pickupLocation === b.dropoffLocation
          ? b.pickupLocation
          : `${b.pickupLocation} → ${b.dropoffLocation}`,
      customer: b.customerUsername,
      pickupDate,
      dueDate,
      returnedOn,
      status,
      detail: dueLabel(status, dueDate, returnedOn, today),
      daysLate: status === "late" ? daysOverdue(dueDate, today) : 0,
      totalPrice: Number(b.totalPrice.toString()),
    });
  }

  return rows.sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      (a.status === "returned"
        ? (b.returnedOn ?? "").localeCompare(a.returnedOn ?? "")
        : a.dueDate.localeCompare(b.dueDate))
  );
}

/** REP-1.2: marks a confirmed booking as returned. Throws if it isn't a confirmed booking. */
export async function markBookingReturned(id: string): Promise<void> {
  await db.booking.update({
    where: { id, status: "Confirmed" },
    data: { status: "Returned", returnedAt: new Date() },
  });
}

// ---- Customer rental history ----

/** One card on the customer's Rental History page (plain values only). */
export type CustomerRental = {
  id: string;
  reference: string; // short booking number to quote to staff, e.g. "#3F8A2C1E"
  carTitle: string;
  carDetails: string; // "SUV · Automatic · 5 seats"
  imageUrl: string | null;
  pickupDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
  pickupLocation: string;
  dropoffLocation: string;
  days: number;
  dailyRate: number;
  totalPrice: number;
  status: CustomerRentalStatus;
  detail: string; // "Pick up in 3 days", "Return by Nov 27", ...
  urgent: boolean; // true when an active rental is past its return date
};

/** The signed-in customer's own bookings (never anyone else's). Pending bookings are left out. */
export async function readCustomerRentals(username: string): Promise<CustomerRental[]> {
  const today = todayLocal();
  const bookings = await db.booking.findMany({
    where: { customerUsername: username, status: { in: ["Confirmed", "Returned", "Cancelled"] } },
    include: {
      car: {
        select: { year: true, make: true, model: true, category: true, transmission: true, seats: true, imageUrl: true },
      },
    },
  });

  const rentals: CustomerRental[] = [];
  for (const b of bookings) {
    const pickupDate = dateColumnToString(b.pickupDate);
    const returnDate = dateColumnToString(b.returnDate);
    const returnedOn = b.returnedAt ? timestampToLocalDate(b.returnedAt) : null;

    const status = customerRentalStatus(b.status, b.returnedAt !== null, pickupDate, today);
    if (!status) continue;
    const label = customerRentalLabel(status, pickupDate, returnDate, returnedOn, today);

    rentals.push({
      id: b.id,
      reference: `#${b.id.slice(0, 8).toUpperCase()}`,
      carTitle: `${b.car.year} ${b.car.make} ${b.car.model}`,
      carDetails: `${b.car.category} · ${b.car.transmission} · ${b.car.seats} seats`,
      imageUrl: b.car.imageUrl,
      pickupDate,
      returnDate,
      pickupLocation: b.pickupLocation,
      dropoffLocation: b.dropoffLocation,
      days: Math.max(1, daysBetween(pickupDate, returnDate)),
      dailyRate: Number(b.dailyRate.toString()),
      totalPrice: Number(b.totalPrice.toString()),
      status,
      detail: label.text,
      urgent: label.urgent,
    });
  }
  return rentals;
}

// ---- Late returns (staff Rental Activity button, customer Rental History button) ----

/**
 * How many rentals are late right now: confirmed, not returned, and their return date
 * has passed (Toronto time). Same rule as "Late" on the Rental Activity page.
 * Pass a username to count only that customer's late rentals.
 */
export async function countLateReturns(customerUsername?: string): Promise<number> {
  const today = new Date(`${todayLocal()}T00:00:00Z`); // @db.Date columns are midnight UTC
  return db.booking.count({
    where: {
      status: "Confirmed",
      returnedAt: null,
      returnDate: { lt: today },
      ...(customerUsername ? { customerUsername } : {}),
    },
  });
}
