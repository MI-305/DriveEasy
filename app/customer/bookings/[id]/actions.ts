"use server";

import { redirect } from "next/navigation";
import { confirmBooking } from "@/app/lib/bookings";
import { readSessionCookie } from "@/app/lib/session";

export type ConfirmState = { error: string };

// UA-2.3: runs when the customer enters the emailed code. bookingId is bound in by the form.
export async function confirmBookingAction(
  bookingId: string,
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const customer = await readSessionCookie("customer");
  if (!customer) redirect("/customer/login");

  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your email." };

  const result = await confirmBooking(bookingId, customer.username, code);
  if (!result.ok) return { error: result.error };

  redirect(`/customer/bookings/${bookingId}`); // reload the page, which now shows "Booking confirmed"
}