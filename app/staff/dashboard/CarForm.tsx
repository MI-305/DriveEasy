"use client";

import { useActionState, useEffect } from "react";
import { addCarAction, updateCarAction, type CarFormState } from "./actions";
import { CATEGORIES, TRANSMISSIONS } from "@/app/lib/car-validation";
import { LOCATIONS } from "@/app/lib/locations";
import type { Car } from "@/app/lib/cars";

const inputClass =
  "mt-2 w-full px-4 py-2.5 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-lg focus:outline-none focus:border-indigo-500 transition-colors";

type Props = {
  /** Pass a car to edit it; leave out to add a new one. */
  car?: Car;
  /** Edit mode only: called after a successful save or when Cancel is pressed. */
  onDone?: () => void;
};

/** Starting values for editing, as the strings the form fields use. */
function carToValues(car: Car): Record<string, string> {
  return {
    make: car.make,
    model: car.model,
    year: String(car.year),
    category: car.category,
    transmission: car.transmission,
    seats: String(car.seats),
    dailyRate: car.dailyRate.toFixed(2),
    pickupLocation: car.pickupLocation,
    imageUrl: car.imageUrl ?? "",
    description: car.description ?? "",
  };
}

export default function CarForm({ car, onDone }: Props) {
  const editing = Boolean(car);
  const action = car ? updateCarAction.bind(null, car.id) : addCarAction;
  const initialState: CarFormState = {
    message: "",
    success: false,
    errors: {},
    values: car ? carToValues(car) : {},
    attempt: 0,
  };

  const [state, formAction, pending] = useActionState(action, initialState);
  const v = state.values;

  // Close the editor once a save succeeds.
  useEffect(() => {
    if (editing && state.success) onDone?.();
  }, [editing, state.success, state.attempt, onDone]);

  // Unique ids, so several forms on one page don't clash.
  const idFor = (name: string) => `${car?.id ?? "new"}-${name}`;

  const field = (name: keyof CarFormState["errors"], label: string, input: React.ReactNode, className = "") => (
    <div className={`text-xl font-semibold text-white ${className}`}>
      <label htmlFor={idFor(name)}>{label}</label>
      {input}
      {state.errors[name] && <p className="mt-1 text-base font-normal text-red-300">{state.errors[name]}</p>}
    </div>
  );

  return (
    <form
      key={state.attempt}
      action={formAction}
      className={
        editing
          ? "mt-4 flex flex-col gap-5 border-t border-white/20 pt-4"
          : "w-full bg-white/10 border-3 border-black rounded-xl shadow-xl p-8 flex flex-col gap-5"
      }
    >
      <h2 className={`${editing ? "text-2xl" : "text-3xl"} font-extrabold text-white`}>
        {editing ? "Edit car" : "Add a car"}
      </h2>

      <div className={`grid grid-cols-1 gap-5 ${editing ? "" : "md:grid-cols-2"}`}>
        {field("make", "Make", <input id={idFor("make")} name="make" defaultValue={v.make} placeholder="Toyota" className={inputClass} required />)}
        {field("model", "Model", <input id={idFor("model")} name="model" defaultValue={v.model} placeholder="Corolla" className={inputClass} required />)}
        {field("year", "Year", <input id={idFor("year")} name="year" type="number" defaultValue={v.year} placeholder="2024" className={inputClass} required />)}
        {field(
          "category",
          "Category",
          <select id={idFor("category")} name="category" defaultValue={v.category ?? ""} className={inputClass} required>
            <option value="" disabled>Choose…</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>,
        )}
        {field(
          "transmission",
          "Transmission",
          <select id={idFor("transmission")} name="transmission" defaultValue={v.transmission ?? "Automatic"} className={inputClass} required>
            {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>,
        )}
        {field("seats", "Seats", <input id={idFor("seats")} name="seats" type="number" defaultValue={v.seats ?? "5"} className={inputClass} required />)}
        {field("dailyRate", "Daily rate ($)", <input id={idFor("dailyRate")} name="dailyRate" type="number" step="0.01" defaultValue={v.dailyRate} placeholder="59.99" className={inputClass} required />)}
        {field(
          "pickupLocation",
          "Pickup location",
          <select id={idFor("pickupLocation")} name="pickupLocation" defaultValue={v.pickupLocation ?? ""} className={inputClass} required>
            <option value="" disabled>Choose…</option>
            {LOCATIONS.map((place) => <option key={place} value={place}>{place}</option>)}
          </select>,
        )}
        {field("imageUrl", "Photo link (optional)", <input id={idFor("imageUrl")} name="imageUrl" type="url" defaultValue={v.imageUrl} placeholder="https://…" className={inputClass} />, editing ? "" : "md:col-span-2")}
      </div>

      {field("description", "Description (optional)", <textarea id={idFor("description")} name="description" rows={3} defaultValue={v.description} className={inputClass} />)}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-500 disabled:opacity-60"
        >
          {editing ? (pending ? "SAVING…" : "SAVE CHANGES") : pending ? "ADDING…" : "ADD CAR"}
        </button>
        {editing && (
          <button
            type="button"
            onClick={onDone}
            disabled={pending}
            className="px-6 py-3 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 disabled:opacity-60"
          >
            CANCEL
          </button>
        )}
        <p aria-live="polite" className={`text-lg ${state.success ? "text-emerald-300" : "text-red-300"}`}>
          {state.message}
        </p>
      </div>
    </form>
  );
}
