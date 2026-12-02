// UI-2.1: rules for the payment details a customer enters. No database code,
// so the confirm-booking step and the pay-online step check payments the same way.
import { PAYMENT_OPTIONS, type PaymentMethodId } from "@/app/lib/payment-options";

/** What a booking uses unless the customer picks something else. */
export const DEFAULT_PAYMENT_METHOD: PaymentMethodId = "pay-in-person";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True if the value is one of the ids in PAYMENT_OPTIONS ("card", "paypal", "pay-in-person"). */
export function isPaymentMethod(value: unknown): value is PaymentMethodId {
  return PAYMENT_OPTIONS.some((option) => option.id === value);
}

export type CheckedPayment =
  | { ok: true; method: PaymentMethodId; cardLast4?: string; paypalEmail?: string }
  | { ok: false; error: string };

/** Checks a payment choice. Card needs exactly 4 digits; PayPal needs an email address. */
export function checkPaymentInput(input: { method: unknown; cardLast4?: unknown; paypalEmail?: unknown }): CheckedPayment {
  const method = input.method;
  if (!isPaymentMethod(method)) return { ok: false, error: "Choose a payment method." };

  const cardLast4 = typeof input.cardLast4 === "string" ? input.cardLast4.trim() : "";
  const paypalEmail = typeof input.paypalEmail === "string" ? input.paypalEmail.trim() : "";

  if (method === "card") {
    return /^\d{4}$/.test(cardLast4)
      ? { ok: true, method, cardLast4 }
      : { ok: false, error: "Enter the last 4 digits of your card." };
  }
  if (method === "paypal") {
    return EMAIL.test(paypalEmail)
      ? { ok: true, method, paypalEmail }
      : { ok: false, error: "Enter the email address of your PayPal account." };
  }
  return { ok: true, method };
}
