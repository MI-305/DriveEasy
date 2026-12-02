// UI-2.2: loads a booking and turns it into the receipt PaymentSection shows.
// Server-only (reads the database): never import this from a "use client" file.
import { db } from "@/app/lib/db";
import { buildDigitalReceipt, type BookingReceipt } from "@/app/lib/payment-options";
import { DEFAULT_PAYMENT_METHOD, isPaymentMethod } from "@/app/lib/payment-validation";
import { BUSINESS_TIME_ZONE, dateColumnToString, daysBetween } from "@/app/lib/rental-status";

export { DEFAULT_PAYMENT_METHOD, isPaymentMethod }; // re-exported for older imports

/**
 * The receipt for a booking (Pay in Person if no method has been chosen), or null if it doesn't exist.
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
  if (!booking) return null;
  // No method saved yet = the default, Pay in Person (e.g. bookings confirmed before the default existed).
  const paymentMethod = booking.paymentMethod ?? DEFAULT_PAYMENT_METHOD;
  if (!isPaymentMethod(paymentMethod)) return null;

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
    paymentMethod,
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
