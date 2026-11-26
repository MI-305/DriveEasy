"use client";

import { useState, useTransition } from "react";
import { markReturnedAction } from "./actions";

const buttonBase = "px-4 py-2 rounded-lg font-semibold text-white disabled:opacity-60";

/** REP-1.2: "Mark returned" with an "Are you sure?" step, so a stray click can't close a rental. */
export default function MarkReturnedButton({ bookingId, carTitle }: { bookingId: string; carTitle: string }) {
  const [confirming, setConfirming] = useState(false);
  const [saving, startSaving] = useTransition();

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={`${buttonBase} bg-emerald-600 hover:bg-emerald-500`}>
        MARK RETURNED
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`Confirm return of the ${carTitle}`}>
      <span className="font-semibold text-white">Are you sure?</span>
      <button
        type="button"
        disabled={saving}
        onClick={() => startSaving(() => markReturnedAction(bookingId))}
        className={`${buttonBase} bg-emerald-600 hover:bg-emerald-500`}
      >
        {saving ? "SAVING…" : "YES, RETURNED"}
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => setConfirming(false)}
        className={`${buttonBase} bg-white/10 hover:bg-white/20`}
      >
        CANCEL
      </button>
    </div>
  );
}
