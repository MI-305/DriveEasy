// Date and status rules for rentals. No database code, so it can be tested on its own.

/** "upcoming" = confirmed but not picked up yet; the rental history page leaves those out. */
export type RentalStatus = "late" | "rented" | "returned" | "upcoming";

export const BUSINESS_TIME_ZONE = "America/Toronto";

/** Today's date (YYYY-MM-DD) in the business's time zone; the server itself may run in UTC. */
export function todayLocal(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: BUSINESS_TIME_ZONE });
}

/** A @db.Date column comes back as midnight UTC, so read it in UTC to keep the same calendar day. */
export function dateColumnToString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** A full timestamp (like returnedAt) as the calendar day it was in the business's time zone. */
export function timestampToLocalDate(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: BUSINESS_TIME_ZONE });
}

/** Whole days from one YYYY-MM-DD date to another (positive if `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/**
 * Works out where a confirmed or returned booking stands today.
 * "Late" is never stored: a rental is late when it isn't returned and its return date has passed.
 */
export function rentalStatus(
  pickupDate: string,
  dueDate: string,
  returned: boolean,
  today: string
): RentalStatus {
  if (returned) return "returned";
  if (pickupDate > today) return "upcoming";
  return dueDate < today ? "late" : "rented";
}

/** "2026-11-18" -> "Nov 18" */
export function formatShortDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The short line under the dates: "Due 3 days ago", "Due tomorrow", "Returned Nov 14 · 2 days late". */
export function dueLabel(status: RentalStatus, dueDate: string, returnedOn: string | null, today: string): string {
  if (status === "returned" && returnedOn) {
    const daysLate = daysBetween(dueDate, returnedOn);
    const returned = `Returned ${formatShortDate(returnedOn)}`;
    return daysLate > 0 ? `${returned} · ${plural(daysLate, "day")} late` : returned;
  }

  const daysLeft = daysBetween(today, dueDate);
  if (status === "late") return daysLeft === -1 ? "Due yesterday" : `Due ${plural(-daysLeft, "day")} ago`;
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  return `Due in ${plural(daysLeft, "day")}`;
}

// ---- Customer view ----

export type CustomerRentalStatus = "active" | "upcoming" | "completed" | "cancelled";

/** How a booking looks to the customer. Returns null for "Pending" (not confirmed yet, so not shown). */
export function customerRentalStatus(
  bookingStatus: string,
  returned: boolean,
  pickupDate: string,
  today: string
): CustomerRentalStatus | null {
  if (bookingStatus === "Cancelled") return "cancelled";
  if (returned || bookingStatus === "Returned") return "completed";
  if (bookingStatus === "Confirmed") return pickupDate > today ? "upcoming" : "active";
  return null;
}

/** The line a customer sees on their rental card. `urgent` marks an overdue return. */
export function customerRentalLabel(
  status: CustomerRentalStatus,
  pickupDate: string,
  returnDate: string,
  returnedOn: string | null,
  today: string
): { text: string; urgent: boolean } {
  switch (status) {
    case "upcoming": {
      const days = daysBetween(today, pickupDate);
      return { text: days === 1 ? "Pick up tomorrow" : `Pick up in ${plural(days, "day")}`, urgent: false };
    }
    case "active": {
      const days = daysBetween(today, returnDate);
      if (days < 0) {
        return { text: `Return was due ${formatShortDate(returnDate)}. Please return the car as soon as you can.`, urgent: true };
      }
      return { text: days === 0 ? "Return today" : `Return by ${formatShortDate(returnDate)}`, urgent: false };
    }
    case "completed":
      return { text: returnedOn ? `Returned ${formatShortDate(returnedOn)}` : "Completed", urgent: false };
    case "cancelled":
      return { text: "This booking was cancelled", urgent: false };
  }
}

/** Days past due for a late rental, used in the badge ("Late · 3 days"). */
export function daysOverdue(dueDate: string, today: string): number {
  return Math.max(0, daysBetween(dueDate, today));
}
