"use client";

import { useState } from "react";
import Link from "next/link";
import type { Car } from "@/app/lib/cars";
import { CAR_PATH, carTitle, formatRate } from "@/app/lib/catalog";
import { buttonStyles } from "@/components/layouts/styles";

const MAX_COMPARE = 3;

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

export function CarResults({ cars, bookQuery }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  // Only count cars that are still in the current results.
  const chosen = cars.filter((car) => selectedIds.includes(car.id));
  const showCompare = comparing && chosen.length >= 2;

  const toggle = (id: string) =>
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return chosen.length < MAX_COMPARE ? [...prev, id] : prev;
    });

  if (cars.length === 0) {
    return (
      <p className="bg-white/10 border-3 border-black rounded-xl p-6 text-xl text-center">
        No cars match your search.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {cars.map((car) => {
        const isChosen = chosen.some((c) => c.id === car.id);
        return (
          <article
            key={car.id}
            className="flex flex-col sm:flex-row items-center gap-4 bg-white/10 border-3 border-black rounded-xl shadow-xl p-4"
          >
            {car.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={car.imageUrl}
                alt={carTitle(car)}
                className="w-full sm:w-56 h-36 object-cover rounded-lg bg-black/40"
              />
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
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={isChosen}
                  disabled={!isChosen && chosen.length >= MAX_COMPARE}
                  onChange={() => toggle(car.id)}
                  className="w-5 h-5"
                />
                Compare
              </label>
              <Link
                href={`/customer/dashboard/${car.id}${bookQuery ? `?${bookQuery}` : ""}`}
                className={buttonStyles.primary}
              >
                BOOK NOW
              </Link>
            </div>
          </article>
        );
      })}

      {chosen.length >= 2 && (
        <div className="flex justify-center">
          <button type="button" onClick={() => setComparing((open) => !open)} className={buttonStyles.secondary}>
            {showCompare ? "HIDE COMPARISON" : `COMPARE (${chosen.length})`}
          </button>
        </div>
      )}

      {showCompare && (
        <div className="overflow-x-auto bg-white/10 border-3 border-black rounded-xl shadow-xl">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="p-3" />
                {chosen.map((car) => (
                  <th key={car.id} className="p-3 text-lg">
                    {carTitle(car)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row.label} className="border-t border-white/20">
                  <th className="p-3 font-semibold text-white/70">{row.label}</th>
                  {chosen.map((car) => (
                    <td key={car.id} className="p-3">
                      {row.value(car)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
