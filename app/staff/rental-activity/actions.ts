"use server";

import { refresh } from "next/cache";
import { markBookingReturned } from "@/app/lib/rentals";
import { getStaff } from "@/app/lib/staffAuth";

/** REP-1.2: runs when staff press "Mark returned" on a rental. bookingId is bound in by the page. */
export async function markReturnedAction(bookingId: string): Promise<void> {
  if (!(await getStaff())) return;
  if (typeof bookingId !== "string" || !bookingId) return;

  try {
    await markBookingReturned(bookingId);
  } catch (error) {
    // Already returned, cancelled or deleted: the refreshed list shows its real state.
    console.error("Mark returned error:", error);
  }
  refresh();
}
