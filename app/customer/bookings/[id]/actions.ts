"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { confirmBooking } from "@/app/lib/bookings";
import { readBookingReceipt } from "@/app/lib/payment-receipt";
import { DEFAULT_PAYMENT_METHOD, checkPaymentInput } from "@/app/lib/payment-validation";
import { emailReceipt } from "@/app/lib/receipt-email";
import { readSessionCookie } from "@/app/lib/session";

export type ConfirmState = { error: string };

// UA-2.3 + UI-2.1: runs when the customer enters the emailed code (and their payment choice).
// bookingId is bound in by the form.
export async function confirmBookingAction(
  bookingId: string,
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const customer = await readSessionCookie("customer");
  if (!customer) redirect("/customer/login");

  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit code from your email." };

  // Check the payment details before the code, so a typo here doesn't use up a code attempt.
  const payment = checkPaymentInput({
    method: formData.get("paymentMethod") ?? DEFAULT_PAYMENT_METHOD,
    cardLast4: formData.get("cardLast4"),
    paypalEmail: formData.get("paypalEmail"),
  });
  if (!payment.ok) return { error: payment.error };

  const result = await confirmBooking(bookingId, customer.username, code, payment.method);
  if (!result.ok) return { error: result.error };

  // UI-2.2: email the receipt once the page has been sent, so confirming isn't slowed down.
  // A failed email doesn't undo anything.
  after(async () => {
    const receipt = await readBookingReceipt(bookingId, {
      cardLast4: payment.cardLast4,
      paypalEmail: payment.paypalEmail,
    });
    if (receipt) await emailReceipt(receipt);
  });

  redirect(`/customer/bookings/${bookingId}`); // reload the page, which now shows "Booking confirmed"
}
