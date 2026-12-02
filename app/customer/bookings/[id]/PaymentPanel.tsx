"use client";

import { useState, useTransition } from "react";
import { type BookingReceipt, type PaymentMethodId } from "@/app/lib/payment-options";
import { buttonStyles } from "@/components/layouts/styles";
import { PaymentSection } from "./PaymentSection";
import { savePaymentAction } from "./payment-actions";

type Props = {
  bookingId: string;
  /** The booking's receipt (Pay in Person by default), or null if it couldn't be loaded. */
  initialReceipt: BookingReceipt | null;
};

/**
 * Shows the booking's receipt. While the booking is set to Pay in Person, the customer
 * can switch to paying online (card or PayPal); once paid online, it can't be changed.
 */
export default function PaymentPanel({ bookingId, initialReceipt }: Props) {
  const [receipt, setReceipt] = useState<BookingReceipt | null>(initialReceipt);
  const [choosing, setChoosing] = useState(initialReceipt === null); // showing the options?
  const [method, setMethod] = useState<PaymentMethodId>(initialReceipt ? "card" : "pay-in-person");
  const [cardLast4, setCardLast4] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  const canPayOnline = receipt?.paymentMethod === "pay-in-person";

  const submit = () => {
    // Quick check in the browser; the server checks everything again.
    if (method === "card" && !/^\d{4}$/.test(cardLast4)) {
      setError("Enter the last 4 digits of your card.");
      return;
    }
    if (method === "paypal" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paypalEmail.trim())) {
      setError("Enter the email address of your PayPal account.");
      return;
    }

    setError("");
    startSaving(async () => {
      const result = await savePaymentAction(bookingId, {
        method,
        cardLast4: method === "card" ? cardLast4 : undefined,
        paypalEmail: method === "paypal" ? paypalEmail : undefined,
      });
      if (result.ok) {
        setReceipt(result.receipt);
        setChoosing(false);
      } else {
        setError(result.error);
      }
    });
  };

  const clearError = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setError("");
  };

  return (
    <section className="flex flex-col gap-4 bg-black/20 rounded-lg p-4">
      <PaymentSection
        selectedMethod={method}
        onSelectMethod={clearError(setMethod)}
        cardLast4={cardLast4}
        onCardLast4Change={clearError(setCardLast4)}
        paypalEmail={paypalEmail}
        onPaypalEmailChange={clearError(setPaypalEmail)}
        receipt={choosing ? null : receipt}
      />

      {choosing ? (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={submit} disabled={saving} className={buttonStyles.primary}>
            {saving ? "SAVING…" : "CONFIRM PAYMENT"}
          </button>
          {receipt && (
            <button
              type="button"
              onClick={() => {
                setChoosing(false);
                setError("");
              }}
              disabled={saving}
              className={buttonStyles.back}
            >
              CANCEL
            </button>
          )}
          {error && (
            <p role="alert" className="text-red-300 font-semibold">
              {error}
            </p>
          )}
        </div>
      ) : (
        canPayOnline && (
          <div className="flex flex-wrap items-center gap-4">
            <p className="text-white/80">Paying in person at pick-up. Prefer to pay now?</p>
            <button type="button" onClick={() => setChoosing(true)} className={buttonStyles.secondary}>
              PAY ONLINE INSTEAD
            </button>
          </div>
        )
      )}
    </section>
  );
}
