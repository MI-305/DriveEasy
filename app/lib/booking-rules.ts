// UA-2.1: Booking rules (dates, price, overlapping bookings).
// No database code here, so the booking form, the server and the test script can all use it.

export const MAX_RENTAL_DAYS = 30;
export const CODE_MINUTES = 10; // how long the emailed confirmation code works
export const MAX_CODE_ATTEMPTS = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date as YYYY-MM-DD in the business's time zone (the server may run in UTC). */
export const todayInToronto = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });

/** "2026-12-01" -> that date at midnight UTC, or null if it isn't a real date. */
export function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? date : null;
}

/** A date back to YYYY-MM-DD. */
export const formatDay = (date: Date) => date.toISOString().slice(0, 10);

/** Number of days charged. Picking up Dec 1 and returning Dec 4 is 3 days. */
export const rentalDays = (pickupDate: Date, returnDate: Date) =>
  Math.round((returnDate.getTime() - pickupDate.getTime()) / DAY_MS);

export const totalPrice = (dailyRate: number, days: number) => Math.round(dailyRate * days * 100) / 100;

type Dates = { pickupDate: Date; returnDate: Date };

/** Two bookings clash if one starts before the other ends. The return day is free for the next customer. */
export const overlaps = (a: Dates, b: Dates) => a.pickupDate < b.returnDate && b.pickupDate < a.returnDate;

/** Confirmed bookings always hold the car. Pending ones only hold it while their code still works. */
export const holdsCar = (booking: { status: string; codeExpiresAt: Date | null }, now: Date) =>
  booking.status === "Confirmed" ||
  (booking.status === "Pending" && booking.codeExpiresAt !== null && booking.codeExpiresAt > now);

export type BookingFieldErrors = { pickupDate?: string; returnDate?: string; dropoffLocation?: string };

/** Checks the dates typed into the booking form. `today` is YYYY-MM-DD. */
export function validateBookingDates(
  form: { pickupDate?: string; returnDate?: string },
  today: string,
): { dates: Dates & { days: number }; errors?: undefined } | { dates?: undefined; errors: BookingFieldErrors } {
  const errors: BookingFieldErrors = {};
  const pickupDate = parseDay(form.pickupDate ?? "");
  const returnDate = parseDay(form.returnDate ?? "");
  const todayDate = parseDay(today);

  if (!pickupDate) errors.pickupDate = "Choose a pick-up date.";
  else if (todayDate && pickupDate < todayDate) errors.pickupDate = "Pick-up date can't be in the past.";

  if (!returnDate) errors.returnDate = "Choose a return date.";
  else if (pickupDate && returnDate <= pickupDate) errors.returnDate = "Return date must be after the pick-up date.";
  else if (pickupDate && rentalDays(pickupDate, returnDate) > MAX_RENTAL_DAYS)
    errors.returnDate = `Rentals can be at most ${MAX_RENTAL_DAYS} days.`;

  if (!pickupDate || !returnDate || Object.keys(errors).length > 0) return { errors };
  return { dates: { pickupDate, returnDate, days: rentalDays(pickupDate, returnDate) } };
}