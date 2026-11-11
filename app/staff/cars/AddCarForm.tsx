"use client";

import { useActionState } from "react";
import { addCarAction, type AddCarState } from "./actions";
import { CATEGORIES, TRANSMISSIONS } from "@/lib/car-validation";

const initialState: AddCarState = { message: "", success: false, errors: {}, values: {}, attempt: 0 };

const inputClass =
  "mt-2 w-full px-4 py-2.5 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-lg focus:outline-none focus:border-indigo-500 transition-colors";

export default function AddCarForm() {
  const [state, formAction, pending] = useActionState(addCarAction, initialState);
  const v = state.values;

  const field = (name: keyof AddCarState["errors"], label: string, input: React.ReactNode) => (
    <div className="text-xl font-semibold text-white">
      <label htmlFor={name}>{label}</label>
      {input}
      {state.errors[name] && <p className="mt-1 text-base font-normal text-red-300">{state.errors[name]}</p>}
    </div>
  );

  return (
    <form key={state.attempt} action={formAction} className="w-full bg-white/10 border-3 border-black rounded-xl shadow-xl p-8 flex flex-col gap-5">
      <h2 className="text-3xl font-extrabold text-white">Add a car</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {field("make", "Make", <input id="make" name="make" defaultValue={v.make} placeholder="Toyota" className={inputClass} required />)}
        {field("model", "Model", <input id="model" name="model" defaultValue={v.model} placeholder="Corolla" className={inputClass} required />)}
        {field("year", "Year", <input id="year" name="year" type="number" defaultValue={v.year} placeholder="2024" className={inputClass} required />)}
        {field(
          "category",
          "Category",
          <select id="category" name="category" defaultValue={v.category ?? ""} className={inputClass} required>
            <option value="" disabled>Choose…</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>,
        )}
        {field(
          "transmission",
          "Transmission",
          <select id="transmission" name="transmission" defaultValue={v.transmission ?? "Automatic"} className={inputClass} required>
            {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>,
        )}
        {field("seats", "Seats", <input id="seats" name="seats" type="number" defaultValue={v.seats ?? "5"} className={inputClass} required />)}
        {field("dailyRate", "Daily rate ($)", <input id="dailyRate" name="dailyRate" type="number" step="0.01" defaultValue={v.dailyRate} placeholder="59.99" className={inputClass} required />)}
        {field("imageUrl", "Photo link (optional)", <input id="imageUrl" name="imageUrl" type="url" defaultValue={v.imageUrl} placeholder="https://…" className={inputClass} />)}
      </div>

      {field("description", "Description (optional)", <textarea id="description" name="description" rows={3} defaultValue={v.description} className={inputClass} />)}

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-500 disabled:opacity-60"
        >
          {pending ? "ADDING…" : "ADD CAR"}
        </button>
        <p aria-live="polite" className={`text-lg ${state.success ? "text-emerald-300" : "text-red-300"}`}>
          {state.message}
        </p>
      </div>
    </form>
  );
}