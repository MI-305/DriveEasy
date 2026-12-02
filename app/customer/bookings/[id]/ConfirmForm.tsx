"use client";

import { useActionState, useState } from "react";
import type { PaymentMethodId } from "@/app/lib/payment-options";
import { DEFAULT_PAYMENT_METHOD, checkPaymentInput } from "@/app/lib/payment-validation";
import { buttonStyles } from "@/components/layouts/styles";
import { confirmBookingAction, type ConfirmState } from "./actions";
import { PaymentSection } from "./PaymentSection";

// UA-2.3 + UI-2.1: choose how to pay (Pay in Person by default) and enter the emailed code.
// The code is what confirms the booking; the payment choice is saved at the same moment.
export default function ConfirmForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState<ConfirmState, FormData>(
    confirmBookingAction.bind(null, bookingId),
    { error: "" },
  );
  const [method, setMethod] = useState<PaymentMethodId>(DEFAULT_PAYMENT_METHOD);
  const [cardLast4, setCardLast4] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [paymentError, setPaymentError] = useState("");

  // Quick check in the browser before sending; the server checks everything again.
  const checkBeforeSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const payment = checkPaymentInput({ method, cardLast4, paypalEmail });
    if (!payment.ok) {
      event.preventDefault();
      setPaymentError(payment.error);
    } else {
      setPaymentError("");
    }
  };

  const clearError = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPaymentError("");
  };

  const error = paymentError || state.error;

  return (
    <form action={formAction} onSubmit={checkBeforeSubmit} className="flex flex-col gap-5">
      {/* 1. Payment */}
      <section className="flex flex-col gap-3 bg-black/20 rounded-lg p-4">
        <h2 className="text-xl font-semibold">1. How would you like to pay?</h2>
        <PaymentSection
          selectedMethod={method}
          onSelectMethod={clearError(setMethod)}
          cardLast4={cardLast4}
          onCardLast4Change={clearError(setCardLast4)}
          paypalEmail={paypalEmail}
          onPaypalEmailChange={clearError(setPaypalEmail)}
          receipt={null}
        />
        {/* PaymentSection's own fields have no names, so these carry the choice to the server. */}
        <input type="hidden" name="paymentMethod" value={method} />
        <input type="hidden" name="cardLast4" value={method === "card" ? cardLast4 : ""} />
        <input type="hidden" name="paypalEmail" value={method === "paypal" ? paypalEmail : ""} />
      </section>

      {/* 2. Code */}
      <section className="flex flex-col items-center gap-3 bg-black/20 rounded-lg p-4">
        <label className="text-xl font-semibold text-center">
          2. Enter the 6-digit code we emailed you
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="123456"
            required
            className="mt-3 block mx-auto w-48 px-4 py-3 rounded-lg bg-black/40 border border-white/20 text-white text-3xl text-center tracking-[0.4em] focus:outline-none focus:border-indigo-500"
          />
        </label>
      </section>

      <div className="flex flex-col items-center gap-3">
        {error && (
          <p role="alert" className="text-lg text-red-300">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "CHECKING…" : "CONFIRM BOOKING"}
        </button>
      </div>
    </form>
  );
}
