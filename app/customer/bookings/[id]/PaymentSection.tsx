"use client";

import React from "react";
import {
  PAYMENT_OPTIONS,
  PaymentMethodId,
  BookingReceipt,
  getPaymentOption,
} from "@/app/lib/payment-options";

interface PaymentSectionProps {
  selectedMethod: PaymentMethodId;
  onSelectMethod: (method: PaymentMethodId) => void;
  cardLast4: string;
  onCardLast4Change: (value: string) => void;
  paypalEmail: string;
  onPaypalEmailChange: (value: string) => void;
  receipt: BookingReceipt | null;
}

export function PaymentSection({
  selectedMethod,
  onSelectMethod,
  cardLast4,
  onCardLast4Change,
  paypalEmail,
  onPaypalEmailChange,
  receipt,
}: PaymentSectionProps) {
  const activeOption = getPaymentOption(selectedMethod);

  // UI-2.2: Digital receipt shown after booking is confirmed
  if (receipt) {
    return (
      <div className="border rounded-lg p-4 space-y-2">
        <h3 className="text-lg font-semibold">Digital Receipt</h3>
        <p>
          <strong>Booking ID:</strong> {receipt.bookingId}
        </p>
        <p>
          <strong>Customer:</strong> {receipt.customerName} ({receipt.customerEmail})
        </p>
        <p>
          <strong>Vehicle:</strong> {receipt.carName}
        </p>
        <p>
          <strong>Rental Dates:</strong> {receipt.pickupDate} → {receipt.returnDate} (
          {receipt.rentalDays} {receipt.rentalDays === 1 ? "day" : "days"})
        </p>
        <p>
          <strong>Payment Method:</strong> {receipt.paymentLabel} ({receipt.paymentReference})
        </p>
        <p>
          <strong>Total:</strong> ${receipt.totalPrice.toFixed(2)}
        </p>
        <p>
          <strong>Confirmed At:</strong> {receipt.confirmedAt}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* UI-2.1: Available payment options */}
      <div>
        <p className="font-medium mb-2">Select Payment Method</p>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_OPTIONS.map((option) => {
            const isSelected = option.id === selectedMethod;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onSelectMethod(option.id)}
                aria-pressed={isSelected}
                className={`px-3 py-2 rounded border text-sm ${
                  isSelected ? "font-semibold ring-2" : ""
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* UI-2.2: Payment navigation / instructions & method-specific fields */}
      <div className="border rounded-lg p-3 space-y-2">
        <p className="text-sm">{activeOption.instructions}</p>

        {selectedMethod === "card" && (
          <div>
            <label className="block text-sm font-medium mb-1">
              Card Last 4 Digits (Demo)
            </label>
            <input
              type="text"
              maxLength={4}
              value={cardLast4}
              onChange={(e) => onCardLast4Change(e.target.value.replace(/\D/g, ""))}
              placeholder="4242"
              className="border rounded px-2 py-1 text-sm w-32"
            />
          </div>
        )}

        {selectedMethod === "paypal" && (
          <div>
            <label className="block text-sm font-medium mb-1">PayPal Email</label>
            <input
              type="email"
              value={paypalEmail}
              onChange={(e) => onPaypalEmailChange(e.target.value)}
              placeholder="name@example.com"
              className="border rounded px-2 py-1 text-sm w-64"
            />
          </div>
        )}
      </div>
    </div>
  );
}
