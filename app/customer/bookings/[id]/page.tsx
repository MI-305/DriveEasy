import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PaymentPanel from "./PaymentPanel";
import { readBookingReceipt } from "@/app/lib/payment-receipt";
import { readCustomerBooking } from "@/app/lib/bookings";
import { requireCustomer } from "@/app/lib/customerAuth";
import { SEARCH_PATH } from "@/app/lib/catalog";
import { buttonStyles } from "@/components/layouts/styles";
import ConfirmForm from "./ConfirmForm";

type Props = { params: Promise<{ id: string }> };

// UA-2.3: /customer/bookings/<id>. Enter the code, then see the confirmed booking.
export default function BookingPage({ params }: Props) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900 text-white px-6 py-10">
      <Suspense fallback={<p className="text-center text-white/70 text-lg">Loading booking…</p>}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}

async function BookingContent({ params }: Props) {
  const customer = await requireCustomer();
  const { id } = await params;
  const booking = await readCustomerBooking(id, customer.username);
  if (!booking) notFound();

  const expired =
    booking.status === "Pending" && (!booking.codeExpiresAt || new Date(booking.codeExpiresAt) <= new Date());

  const heading =
    booking.status === "Confirmed" ? "Booking confirmed!" : booking.status === "Pending" ? "Confirm your booking" : `Booking ${booking.status.toLowerCase()}`;

  const receipt = booking.status === "Confirmed" ? await readBookingReceipt(booking.id) : null;

  return (
    <div className="mx-auto w-full max-w-2xl flex flex-col gap-6 bg-white/10 border-3 border-black rounded-xl shadow-xl p-6">
      <h1 className={`text-4xl font-extrabold tracking-tight ${booking.status === "Confirmed" ? "text-emerald-300" : ""}`}>
        {heading}
      </h1>

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-lg">
        <dt className="text-white/70">Car</dt>
        <dd className="font-semibold">{booking.carTitle}</dd>
        <dt className="text-white/70">Pick-up</dt>
        <dd>{booking.pickupDate} at {booking.pickupLocation}</dd>
        <dt className="text-white/70">Return</dt>
        <dd>{booking.returnDate} at {booking.dropoffLocation}</dd>
        <dt className="text-white/70">Total</dt>
        <dd className="font-semibold">${booking.totalPrice.toFixed(2)}</dd>
        <dt className="text-white/70">Booking ID</dt>
        <dd className="font-mono text-sm break-all">{booking.id}</dd>
      </dl>

      {booking.status === "Pending" && !expired && <ConfirmForm bookingId={booking.id} />}

      {booking.status === "Pending" && expired && (
        <p className="bg-black/30 rounded-lg p-4 text-center">
          This code has expired, so the car is no longer held for you.{" "}
          <Link href={`${SEARCH_PATH}/${booking.carId}`} className="underline font-semibold">
            Book it again
          </Link>
        </p>
      )}

      {booking.status === "Confirmed" && <PaymentPanel bookingId={booking.id} initialReceipt={receipt} />}

      <div className="flex flex-wrap justify-center gap-4">
        <Link href={SEARCH_PATH} className={buttonStyles.back}>
          BACK TO SEARCH
        </Link>
        <Link href="/customer/rental-history" className={buttonStyles.secondary}>
          RENTAL HISTORY
        </Link>
      </div>
    </div>
  );
}