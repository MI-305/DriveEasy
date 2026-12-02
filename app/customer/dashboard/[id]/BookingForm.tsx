"use client";

import { useActionState, useState } from "react";
import { startBookingAction, type BookingFormState } from "./actions";
import { parseDay, rentalDays, totalPrice, MAX_RENTAL_DAYS } from "@/app/lib/booking-rules";
import { buttonStyles } from "@/components/layouts/styles";
import { DropoffChoice } from "@/components/layouts/LocationPicker";

const fieldStyles =
  "mt-2 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/20 text-white text-lg focus:outline-none focus:border-indigo-500 transition-colors [&>option]:text-black";

type Props = {
  carId: string;
  dailyRate: number;
  pickupLocation: string;
  today: string; // YYYY-MM-DD, earliest pick-up date
  /** Choices carried over from the search (may be empty). */
  initial: { pickupDate: string; dropoffLocation: string };
};

// UA-2.2: the booking form on a car's page.
export default function BookingForm({ carId, dailyRate, pickupLocation, today, initial }: Props) {
  const initialState: BookingFormState = {
    message: "",
    errors: {},
    values: { pickupDate: initial.pickupDate, dropoffLocation: initial.dropoffLocation || pickupLocation },
    attempt: 0,
  };
  const [state, formAction, pending] = useActionState(startBookingAction.bind(null, carId), initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 bg-black/30 rounded-lg p-5">
      <h2 className="text-2xl font-extrabold">Book this car</h2>
      {/* key: redraw the fields with the values sent back after a failed submit */}
      <BookingFields
        key={state.attempt}
        state={state}
        dailyRate={dailyRate}
        today={today}
        pickupLocation={pickupLocation}
      />

      {/* UI-2.1 (payment options) goes here. */}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "BOOKING…" : "BOOK THIS CAR"}
        </button>
        <p aria-live="polite" className="text-lg text-red-300">
          {state.message}
        </p>
      </div>
    </form>
  );
}

function BookingFields({
  state,
  dailyRate,
  today,
  pickupLocation,
}: {
  state: BookingFormState;
  dailyRate: number;
  today: string;
  pickupLocation: string;
}) {
  const [pickupDate, setPickupDate] = useState(state.values.pickupDate ?? "");
  const [returnDate, setReturnDate] = useState(state.values.returnDate ?? "");

  // Live price while the customer picks dates (the server works it out again when booking).
  const from = parseDay(pickupDate);
  const to = parseDay(returnDate);
  const days = from && to ? rentalDays(from, to) : 0;

  const error = (name: keyof BookingFormState["errors"]) =>
    state.errors[name] && <p className="mt-1 text-base font-normal text-red-300">{state.errors[name]}</p>;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-lg font-semibold">
        <label>
          Pick-up date
          <input
            type="date"
            name="pickupDate"
            min={today}
            value={pickupDate}
            onChange={(e) => setPickupDate(e.target.value)}
            className={fieldStyles}
            required
          />
          {error("pickupDate")}
        </label>

        <label>
          Return date
          <input
            type="date"
            name="returnDate"
            min={pickupDate || today}
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            className={fieldStyles}
            required
          />
          {error("returnDate")}
        </label>
      </div>

      {/* Drop-off: "Return to the same location" (the car's branch) or pick another city and branch.
          Still sends a real location as "dropoffLocation", so the booking action is unchanged. */}
      <div>
        <DropoffChoice pickupLocation={pickupLocation} defaultValue={state.values.dropoffLocation ?? ""} />
        {error("dropoffLocation")}
      </div>

      <p className="text-xl font-semibold text-emerald-300">
        {days > 0 && days <= MAX_RENTAL_DAYS
          ? `${days} day${days === 1 ? "" : "s"} × $${dailyRate.toFixed(2)} = $${totalPrice(dailyRate, days).toFixed(2)}`
          : "Pick your dates to see the total."}
      </p>
    </>
  );
}
