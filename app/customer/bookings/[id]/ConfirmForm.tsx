"use client";

import { useActionState } from "react";
import { confirmBookingAction, type ConfirmState } from "./actions";
import { buttonStyles } from "@/components/layouts/styles";

// UA-2.3: the "enter your code" box.
export default function ConfirmForm({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState<ConfirmState, FormData>(
    confirmBookingAction.bind(null, bookingId),
    { error: "" },
  );

  return (
    <form action={formAction} className="flex flex-col items-center gap-4">
      <label className="text-xl font-semibold text-center">
        Enter the 6-digit code we emailed you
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
      {state.error && (
        <p role="alert" className="text-lg text-red-300">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonStyles.primary}>
        {pending ? "CHECKING…" : "CONFIRM BOOKING"}
      </button>
    </form>
  );
}