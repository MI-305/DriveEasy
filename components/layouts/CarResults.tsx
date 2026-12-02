"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Car } from "@/app/lib/cars";
import { carTitle, formatRate } from "@/app/lib/catalog";
import { buttonStyles } from "@/components/layouts/styles";

const MAX_COMPARE = 3;
// Kept for this browser tab, so picks survive filter changes and refreshes.
const STORAGE_KEY = "driveeasy-compare";

const COMPARE_ROWS: { label: string; value: (car: Car) => string }[] = [
  { label: "Price", value: (car) => formatRate(car.dailyRate) },
  { label: "Year", value: (car) => String(car.year) },
  { label: "Category", value: (car) => car.category },
  { label: "Transmission", value: (car) => car.transmission },
  { label: "Seats", value: (car) => String(car.seats) },
  { label: "Pick-up location", value: (car) => car.pickupLocation },
];

type Props = {
  cars: Car[];
  /** Search choices (pick-up date, locations) carried over to the car's page. */
  bookQuery: string;
};

const carHref = (car: Car, bookQuery: string) => `/customer/dashboard/${car.id}${bookQuery ? `?${bookQuery}` : ""}`;

export function CarResults({ cars, bookQuery }: Props) {
  // The chosen cars themselves (not just ids), so they stay chosen when the filters change.
  const [selected, setSelected] = useState<Car[]>([]);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setSelected(saved.slice(0, MAX_COMPARE));
    } catch {
      // Storage unavailable or unreadable: start with nothing chosen.
    }
  }, []);

  const save = (next: Car[]) => {
    setSelected(next);
    if (next.length < 2) setComparing(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not saved for later, but the current page still works.
    }
  };

  const isChosen = (id: string) => selected.some((car) => car.id === id);
  const toggle = (car: Car) => {
    if (isChosen(car.id)) save(selected.filter((c) => c.id !== car.id));
    else if (selected.length < MAX_COMPARE) save([...selected, car]);
  };
  const full = selected.length >= MAX_COMPARE;

  return (
    <div className="flex flex-col gap-4">
      {cars.length === 0 ? (
        <p className="bg-white/10 border-3 border-black rounded-xl p-6 text-xl text-center">No cars match your search.</p>
      ) : (
        cars.map((car) => {
          const chosen = isChosen(car.id);
          return (
            <article
              key={car.id}
              className={`flex flex-col sm:flex-row items-center gap-4 bg-white/10 border-3 rounded-xl shadow-xl p-4 ${
                chosen ? "border-indigo-400" : "border-black"
              }`}
            >
              {car.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={car.imageUrl} alt={carTitle(car)} className="w-full sm:w-56 h-36 object-cover rounded-lg bg-black/40" />
              ) : (
                <div className="w-full sm:w-56 h-36 flex items-center justify-center rounded-lg bg-black/40 text-white/50">
                  No photo
                </div>
              )}

              <div className="flex-1 w-full text-left">
                <h3 className="text-2xl font-extrabold">{carTitle(car)}</h3>
                <p className="text-xl font-semibold text-emerald-300 mt-1">Price: {formatRate(car.dailyRate)}</p>
                <p className="text-white/70 mt-1">
                  {car.category} · {car.transmission} · {car.seats} seats
                </p>
                <p className="text-white/70">Pick-up: {car.pickupLocation}</p>
              </div>

              <div className="flex flex-row sm:flex-col items-center gap-3">
                <label
                  className="flex items-center gap-2 font-semibold"
                  title={!chosen && full ? `You can compare up to ${MAX_COMPARE} cars` : undefined}
                >
                  <input
                    type="checkbox"
                    checked={chosen}
                    disabled={!chosen && full}
                    onChange={() => toggle(car)}
                    className="w-5 h-5 accent-indigo-500"
                  />
                  Compare
                </label>
                <Link href={carHref(car, bookQuery)} className={buttonStyles.primary}>
                  BOOK NOW
                </Link>
              </div>
            </article>
          );
        })
      )}

      {/* Room so the compare bar never covers the last car. */}
      {selected.length > 0 && <div className="h-28" aria-hidden="true" />}

      {selected.length > 0 && (
        <CompareBar
          selected={selected}
          onRemove={(id) => save(selected.filter((c) => c.id !== id))}
          onClear={() => save([])}
          onCompare={() => setComparing(true)}
        />
      )}

      {comparing && selected.length >= 2 && (
        <CompareDialog
          cars={selected}
          bookQuery={bookQuery}
          onRemove={(id) => save(selected.filter((c) => c.id !== id))}
          onClose={() => setComparing(false)}
        />
      )}
    </div>
  );
}

/** Pinned to the bottom of the screen whenever at least one car is chosen. */
function CompareBar({
  selected,
  onRemove,
  onClear,
  onCompare,
}: {
  selected: Car[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onCompare: () => void;
}) {
  const ready = selected.length >= 2;
  return (
    <div role="region" aria-label="Cars to compare" className="fixed inset-x-0 bottom-0 z-40 border-t-3 border-black bg-slate-900/95 backdrop-blur-md shadow-2xl">
      <div className="mx-auto max-w-6xl px-6 py-3 flex flex-wrap items-center gap-3 text-white">
        <span className="font-bold">
          Compare ({selected.length}/{MAX_COMPARE})
        </span>

        <ul className="flex flex-wrap gap-2 flex-1 min-w-0">
          {selected.map((car) => (
            <li key={car.id} className="flex items-center gap-2 pl-3 pr-1 py-1 rounded-full bg-white/10 border border-white/20 text-sm">
              <span className="truncate max-w-48" title={`${carTitle(car)} · ${car.pickupLocation}`}>
                {carTitle(car)}
              </span>
              <button
                type="button"
                onClick={() => onRemove(car.id)}
                aria-label={`Remove ${carTitle(car)} from comparison`}
                className="w-6 h-6 rounded-full hover:bg-white/20 leading-none"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        {!ready && <span className="text-sm text-white/60">Pick 1 more car to compare</span>}
        <button type="button" onClick={onCompare} disabled={!ready} className={buttonStyles.secondary}>
          COMPARE
        </button>
        <button type="button" onClick={onClear} className={buttonStyles.back}>
          CLEAR
        </button>
      </div>
    </div>
  );
}

/** The side-by-side comparison, as a pop-up over the page. Esc or the close button closes it. */
function CompareDialog({
  cars,
  bookQuery,
  onRemove,
  onClose,
}: {
  cars: Car[];
  bookQuery: string;
  onRemove: (id: string) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Mark the lowest price, but only if one car is actually cheapest.
  const lowest = Math.min(...cars.map((car) => car.dailyRate));
  const cheapestIds = cars.filter((car) => car.dailyRate === lowest).map((car) => car.id);
  const markCheapest = cheapestIds.length === 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-5xl max-h-[88vh] overflow-auto bg-slate-900 border-3 border-black rounded-xl shadow-2xl text-white"
      >
        <div className="sticky top-0 flex items-center justify-between gap-4 px-5 py-4 bg-slate-900 border-b border-white/15">
          <h2 id="compare-title" className="text-2xl font-extrabold">
            Compare cars
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} className={buttonStyles.back}>
            CLOSE
          </button>
        </div>

        <div className="overflow-x-auto p-5">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="p-3 w-40" />
                {cars.map((car) => (
                  <th key={car.id} className="p-3 align-top min-w-52">
                    {car.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={car.imageUrl} alt="" className="w-full aspect-[4/3] object-cover rounded-lg bg-black/40" />
                    ) : (
                      <div className="w-full aspect-[4/3] flex items-center justify-center rounded-lg bg-black/40 text-white/50 font-normal">
                        No photo
                      </div>
                    )}
                    <div className="mt-2 text-lg font-extrabold">{carTitle(car)}</div>
                    <button
                      type="button"
                      onClick={() => onRemove(car.id)}
                      className="mt-1 text-sm font-normal text-white/60 underline hover:text-white"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label} className="border-t border-white/15">
                  <th scope="row" className="p-3 font-semibold text-white/70">
                    {row.label}
                  </th>
                  {cars.map((car) => (
                    <td key={car.id} className="p-3">
                      {row.value(car)}
                      {row.label === "Price" && markCheapest && cheapestIds[0] === car.id && (
                        <span className="ml-2 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-600/30 text-emerald-200">
                          Lowest
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-white/15">
                <th scope="row" className="p-3" />
                {cars.map((car) => (
                  <td key={car.id} className="p-3">
                    <Link href={carHref(car, bookQuery)} className={buttonStyles.primary}>
                      BOOK NOW
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
