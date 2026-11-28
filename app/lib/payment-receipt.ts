// UI-2.2: loads a booking and turns it into the receipt PaymentSection shows.
import { db } from "@/app/lib/db";
import {
  PAYMENT_OPTIONS,
  buildDigitalReceipt,
  type BookingReceipt,
  type PaymentMethodId,
} from "@/app/lib/payment-options";
import { BUSINESS_TIME_ZONE, dateColumnToString, daysBetween } from "@/app/lib/rental-status";

/** True if the value is one of the ids in PAYMENT_OPTIONS ("card", "paypal", "pay-in-person"). */
export function isPaymentMethod(value: unknown): value is PaymentMethodId {
  return PAYMENT_OPTIONS.some((option) => option.id === value);
}

/**
 * The receipt for a booking that has a payment method saved, or null if it has none.
 * Only the method is stored on the booking, so the card digits / PayPal email appear
 * on the receipt only when passed in (right after paying).
 */
export async function readBookingReceipt(
  bookingId: string,
  details: { cardLast4?: string; paypalEmail?: string } = {}
): Promise<BookingReceipt | null> {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: {
      car: { select: { year: true, make: true, model: true } },
      customer: { select: { username: true, email: true } },
    },
  });
  if (!booking || !isPaymentMethod(booking.paymentMethod)) return null;

  const pickupDate = dateColumnToString(booking.pickupDate);
  const returnDate = dateColumnToString(booking.returnDate);

  const receipt = buildDigitalReceipt({
    bookingId: booking.id,
    customerName: booking.customer.username,
    customerEmail: booking.customer.email ?? "",
    carName: `${booking.car.year} ${booking.car.make} ${booking.car.model}`,
    pickupDate,
    returnDate,
    rentalDays: Math.max(1, daysBetween(pickupDate, returnDate)),
    totalPrice: Number(booking.totalPrice.toString()),
    paymentMethod: booking.paymentMethod,
    cardLast4: details.cardLast4,
    paypalEmail: details.paypalEmail,
  });

  // buildDigitalReceipt stamps "now" in the server's time zone. Show when the booking was
  // actually confirmed, in Toronto time, so the receipt reads the same on every visit.
  const confirmed = booking.confirmedAt ?? booking.createdAt;
  return {
    ...receipt,
    confirmedAt: confirmed.toLocaleString("en-CA", {
      timeZone: BUSINESS_TIME_ZONE,
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
}
