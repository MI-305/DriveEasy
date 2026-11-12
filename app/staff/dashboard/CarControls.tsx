"use client";

import { useState, useTransition } from "react";
import type { Car } from "@/app/lib/cars";
import { deleteCarAction } from "./actions";
import CarForm from "./CarForm";

const buttonBase = "px-4 py-2 text-white font-semibold rounded-lg disabled:opacity-60";

/** EDIT and DELETE buttons for one car card. Editing opens the form inside the card. */
export default function CarControls({ car }: { car: Car }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [deleting, startDelete] = useTransition();

  if (editing) return <CarForm car={car} onDone={() => setEditing(false)} />;

  const remove = () =>
    startDelete(async () => {
      const result = await deleteCarAction(car.id);
      // On success the list refreshes and this card disappears.
      if (!result.ok) {
        setError(result.message);
        setConfirming(false);
      }
    });

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {confirming ? (
        <>
          <span className="font-semibold">
            Delete the {car.year} {car.make} {car.model}?
          </span>
          <button type="button" onClick={remove} disabled={deleting} className={`${buttonBase} bg-red-600 hover:bg-red-500`}>
            {deleting ? "DELETING…" : "YES, DELETE"}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={deleting}
            className={`${buttonBase} bg-white/10 hover:bg-white/20`}
          >
            CANCEL
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setEditing(true)} className={`${buttonBase} bg-indigo-600 hover:bg-indigo-500`}>
            EDIT
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setConfirming(true);
            }}
            className={`${buttonBase} bg-red-700 hover:bg-red-600`}
          >
            DELETE
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="w-full text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
