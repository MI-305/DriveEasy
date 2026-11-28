export const PAYMENT_OPTIONS = [
  {
    id: "card",
    label: "Credit / Debit Card",
    instructions:
      "Enter your card details and verify your email confirmation code to complete your booking.",
  },
  {
    id: "paypal",
    label: "PayPal",
    instructions:
      "Select PayPal and enter your PayPal email, then confirm with your email verification code.",
  },
  {
    id: "pay-in-person",
    label: "Pay in Person",
    instructions:
      "No online payment is charged now. Bring your confirmation code, valid driver's license, and payment at pickup.",
  },
] as const;

export type PaymentMethodId = (typeof PAYMENT_OPTIONS)[number]["id"];

export interface BookingReceipt {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  rentalDays: number;
  totalPrice: number;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  paymentReference: string;
  confirmedAt: string;
}

export function getPaymentOption(methodId: PaymentMethodId) {
  return (
    PAYMENT_OPTIONS.find((option) => option.id === methodId) ?? PAYMENT_OPTIONS[0]
  );
}

export function buildDigitalReceipt(params: {
  bookingId: string;
  customerName: string;
  customerEmail: string;
  carName: string;
  pickupDate: string;
  returnDate: string;
  rentalDays: number;
  totalPrice: number;
  paymentMethod: PaymentMethodId;
  cardLast4?: string;
  paypalEmail?: string;
}): BookingReceipt {
  const option = getPaymentOption(params.paymentMethod);

  let paymentReference = "Due at vehicle pick-up";
  if (params.paymentMethod === "card") {
    const last4 = params.cardLast4?.trim().slice(-4) || "••••";
    paymentReference = `Card ending in ${last4}`;
  } else if (params.paymentMethod === "paypal") {
    paymentReference = params.paypalEmail?.trim() || "PayPal account";
  }

  return {
    bookingId: params.bookingId,
    customerName: params.customerName,
    customerEmail: params.customerEmail,
    carName: params.carName,
    pickupDate: params.pickupDate,
    returnDate: params.returnDate,
    rentalDays: params.rentalDays,
    totalPrice: params.totalPrice,
    paymentMethod: params.paymentMethod,
    paymentLabel: option.label,
    paymentReference,
    confirmedAt: new Date().toLocaleString(),
  };
}
