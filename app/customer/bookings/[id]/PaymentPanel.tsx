"use client";

import { useState, useTransition } from "react";
import { PAYMENT_OPTIONS, type BookingReceipt, type PaymentMethodId } from "@/app/lib/payment-options";
import { buttonStyles } from "@/components/layouts/styles";
import { PaymentSection } from "./PaymentSection";
import { savePaymentAction } from "./payment-actions";

type Props = {
  bookingId: string;
  /** The saved receipt if this booking is already paid, otherwise null. */
  initialReceipt: BookingReceipt | null;
};

/**
 * Holds what the customer picks and types, shows it through PaymentSection,
 * and saves it with savePaymentAction. After saving, PaymentSection shows the receipt.
 */
export default function PaymentPanel({ bookingId, initialReceipt }: Props) {
  const [method, setMethod] = useState<PaymentMethodId>(PAYMENT_OPTIONS[0].id);
  const [cardLast4, setCardLast4] = useState("");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [receipt, setReceipt] = useState<BookingReceipt | null>(initialReceipt);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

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
      if (result.ok) setReceipt(result.receipt);
      else setError(result.error);
    });
  };

  return (
    <section className="flex flex-col gap-4 bg-black/20 rounded-lg p-4">
      <PaymentSection
        selectedMethod={method}
        onSelectMethod={(value) => {
          setMethod(value);
          setError("");
        }}
        cardLast4={cardLast4}
        onCardLast4Change={(value) => {
          setCardLast4(value);
          setError("");
        }}
        paypalEmail={paypalEmail}
        onPaypalEmailChange={(value) => {
          setPaypalEmail(value);
          setError("");
        }}
        receipt={receipt}
      />

      {!receipt && (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={submit} disabled={saving} className={buttonStyles.primary}>
            {saving ? "SAVING…" : "CONFIRM PAYMENT"}
          </button>
          {error && (
            <p role="alert" className="text-red-300 font-semibold">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
