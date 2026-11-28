"use server";

import { db } from "@/app/lib/db";
import { requireCustomer } from "@/app/lib/customerAuth";
import type { BookingReceipt } from "@/app/lib/payment-options";
import { isPaymentMethod, readBookingReceipt } from "@/app/lib/payment-receipt";

export type SavePaymentResult = { ok: true; receipt: BookingReceipt } | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const method = input?.method;
  if (!isPaymentMethod(method)) return { ok: false, error: "Choose a payment method." };

  const cardLast4 = typeof input.cardLast4 === "string" ? input.cardLast4.trim() : "";
  const paypalEmail = typeof input.paypalEmail === "string" ? input.paypalEmail.trim() : "";
  if (method === "card" && !/^\d{4}$/.test(cardLast4)) {
    return { ok: false, error: "Enter the last 4 digits of your card." };
  }
  if (method === "paypal" && !EMAIL.test(paypalEmail)) {
    return { ok: false, error: "Enter the email address of your PayPal account." };
  }

  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    select: { customerUsername: true, status: true, paymentMethod: true },
  });
  // Same message whether it doesn't exist or isn't theirs, so nobody can probe other bookings.
  if (!booking || booking.customerUsername !== customer.username) {
    return { ok: false, error: "Booking not found." };
  }
  if (booking.status !== "Confirmed") return { ok: false, error: "Only confirmed bookings can be paid." };
  if (booking.paymentMethod) return { ok: false, error: "This booking already has a payment method." };

  try {
    // Only saves if no payment method was set in the meantime (e.g. a double click).
    await db.booking.update({
      where: { id: bookingId, paymentMethod: null },
      data: { paymentMethod: method },
    });
  } catch (error) {
    console.error("Save payment error:", error);
    return { ok: false, error: "Couldn't save your payment. Try again." };
  }

  const receipt = await readBookingReceipt(bookingId, {
    cardLast4: method === "card" ? cardLast4 : undefined,
    paypalEmail: method === "paypal" ? paypalEmail : undefined,
  });
  return receipt
    ? { ok: true, receipt }
    : { ok: false, error: "Payment saved, but the receipt couldn't be loaded. Refresh the page." };
}
