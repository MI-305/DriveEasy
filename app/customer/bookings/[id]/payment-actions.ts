"use server";

import { after } from "next/server";
import { db } from "@/app/lib/db";
import { requireCustomer } from "@/app/lib/customerAuth";
import type { BookingReceipt } from "@/app/lib/payment-options";
import { readBookingReceipt } from "@/app/lib/payment-receipt";
import { DEFAULT_PAYMENT_METHOD, checkPaymentInput } from "@/app/lib/payment-validation";
import { emailReceipt } from "@/app/lib/receipt-email";

export type SavePaymentResult = { ok: true; receipt: BookingReceipt } | { ok: false; error: string };


/**
 * UI-2.1 / UI-2.2: saves the customer's payment method on a confirmed booking
 * and returns the digital receipt. Server actions are public endpoints, so every
 * input is checked here even though PaymentPanel checks them too.
 */
export async function savePaymentAction(
  bookingId: string,
  input: { method: string; cardLast4?: string; paypalEmail?: string }
): Promise<SavePaymentResult> {
  const customer = await requireCustomer();

  if (typeof bookingId !== "string" || !bookingId) return { ok: false, error: "Booking not found." };

  const payment = checkPaymentInput({
    method: input?.method,
    cardLast4: input?.cardLast4,
    paypalEmail: input?.paypalEmail,
  });
  if (!payment.ok) return { ok: false, error: payment.error };
  const { method, cardLast4, paypalEmail } = payment;

  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: { customerUsername: true, status: true, paymentMethod: true },
  });
  // Same message whether it doesn't exist or isn't theirs, so nobody can probe other bookings.
  if (!booking || booking.customerUsername !== customer.username) {
    return { ok: false, error: "Booking not found." };
  }
  if (booking.status !== "Confirmed") return { ok: false, error: "Only confirmed bookings can be paid." };
  // Pay in Person (or nothing yet) can still be switched; an online payment can't be changed.
  const changeable = booking.paymentMethod === null || booking.paymentMethod === DEFAULT_PAYMENT_METHOD;
  if (!changeable) return { ok: false, error: "This booking has already been paid online." };

  try {
    // Only saves if it wasn't paid online in the meantime (e.g. a double click).
    await db.booking.update({
      where: {
        id: bookingId,
        OR: [{ paymentMethod: null }, { paymentMethod: DEFAULT_PAYMENT_METHOD }],
      },
      data: { paymentMethod: method },
    });
  } catch (error) {
    console.error("Save payment error:", error);
    return { ok: false, error: "Couldn't save your payment. Try again." };
  }

  const receipt = await readBookingReceipt(bookingId, { cardLast4, paypalEmail });
  // Email the updated receipt after the response is sent, so paying isn't slowed down.
  if (receipt) after(() => emailReceipt(receipt, { updated: true }));

  return receipt
    ? { ok: true, receipt }
    : { ok: false, error: "Payment saved, but the receipt couldn't be loaded. Refresh the page." };
}
