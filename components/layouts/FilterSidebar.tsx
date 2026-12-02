"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CITIES, LOCATION_INFO, isLocation } from "@/app/lib/locations";
import { BuildingIcon, PlaneIcon } from "@/components/layouts/LocationPicker";

type Filters = { pickup: string; pickupLocation: string; type: string };

type Props = {
  /** The search page's address (SEARCH_PATH). */
  searchPath: string;
  /** The filters currently in the URL. */
  filters: Filters;
  /** Car types to offer. */
  types: string[];
  /** YYYY-MM-DD, earliest pick-up date. */
  today: string;
  /** Cars available per pick-up location for the current date and type. */
  counts: Record<string, number>;
};

const panel = "bg-white/10 border-3 border-black rounded-xl shadow-xl p-5 flex-col gap-6 text-white";
const heading = "text-lg font-bold mb-2";

/**
 * Search filters as a sidebar. Every change updates the URL right away (same ?pickup=,
 * ?pickupLocation= and ?type= as before), so results refresh without a Search button and
 * links and the back button still work. On small screens it folds into a "Filters" button.
 */
export function FilterSidebar({ searchPath, filters, types, today, counts }: Props) {
  const router = useRouter();
  const [updating, startUpdate] = useTransition();
  const [current, setCurrent] = useState<Filters>(filters);
  const [openCity, setOpenCity] = useState(
    isLocation(filters.pickupLocation) ? LOCATION_INFO[filters.pickupLocation].city : ""
  );
  const [openOnPhone, setOpenOnPhone] = useState(false);

  // Keep in step when the URL changes some other way (back button, a link).
  useEffect(() => {
    setCurrent(filters);
  }, [filters.pickup, filters.pickupLocation, filters.type]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = (change: Partial<Filters>) => {
    const next = { ...current, ...change };
    setCurrent(next);
    const params = new URLSearchParams();
    if (next.pickup) params.set("pickup", next.pickup);
    if (next.pickupLocation) params.set("pickupLocation", next.pickupLocation);
    if (next.type) params.set("type", next.type);
    const query = params.toString();
    startUpdate(() => router.push(query ? `${searchPath}?${query}` : searchPath, { scroll: false }));
  };

  const clearAll = () => {
    setOpenCity("");
    apply({ pickup: "", pickupLocation: "", type: "" });
  };

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const cityTotal = (city: string) =>
    (CITIES.find((entry) => entry.city === city)?.locations ?? []).reduce((sum, loc) => sum + (counts[loc] ?? 0), 0);
  const activeCount = [current.pickup, current.pickupLocation, current.type].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-3">
      {/* Phones: one button that opens the filters. */}
      <button
        type="button"
        onClick={() => setOpenOnPhone((open) => !open)}
        aria-expanded={openOnPhone}
        className="md:hidden flex items-center justify-between px-4 py-3 rounded-lg bg-white/10 border-3 border-black font-semibold"
      >
        <span>Filters{activeCount > 0 ? ` (${activeCount})` : ""}</span>
        <span aria-hidden="true">{openOnPhone ? "▲" : "▼"}</span>
      </button>

      <aside aria-label="Search filters" className={`${panel} ${openOnPhone ? "flex" : "hidden"} md:flex`}>
        <p aria-live="polite" className="text-sm text-white/60 -mb-4 min-h-5">
          {updating ? "Updating results…" : ""}
        </p>

        {/* Date */}
        <div>
          <label htmlFor="filter-pickup" className={`block ${heading}`}>
            Pick-up date
          </label>
          <input
            id="filter-pickup"
            type="date"
            min={today}
            value={current.pickup}
            onChange={(event) => apply({ pickup: event.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/20 text-white text-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Location: Anywhere, then cities that fold open into their branches */}
        <fieldset>
          <legend className={heading}>Pick-up location</legend>

          <label className="flex items-center gap-3 py-1.5 cursor-pointer">
            <input
              type="radio"
              name="filter-location"
              checked={!current.pickupLocation}
              onChange={() => apply({ pickupLocation: "" })}
              className="h-4 w-4 accent-indigo-400"
            />
            <span className="flex-1">Anywhere</span>
            <span className="text-white/50">{total}</span>
          </label>

          {CITIES.map(({ city, locations }) => {
            const open = openCity === city;
            return (
              <div key={city} className="border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setOpenCity(open ? "" : city)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between py-2 text-left font-semibold text-white/85 hover:text-white"
                >
                  <span>{city}</span>
                  <span className="flex items-center gap-2 text-white/50 font-normal">
                    {!open && cityTotal(city)}
                    <span aria-hidden="true">{open ? "▾" : "▸"}</span>
                  </span>
                </button>

                {open && (
                  <div className="pb-2 pl-2 flex flex-col">
                    {locations.map((location) => {
                      const info = LOCATION_INFO[location];
                      const count = counts[location] ?? 0;
                      return (
                        <label key={location} title={location} className="flex items-center gap-3 py-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="filter-location"
                            checked={current.pickupLocation === location}
                            onChange={() => apply({ pickupLocation: location })}
                            className="h-4 w-4 accent-indigo-400"
                          />
                          {info.airport ? <PlaneIcon /> : <BuildingIcon />}
                          <span className={`flex-1 ${count === 0 ? "text-white/50" : ""}`}>{info.branch}</span>
                          <span className="text-white/50">{count}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </fieldset>

        {/* Type */}
        <div>
          <p className={heading}>Type</p>
          <div className="flex flex-wrap gap-2">
            {["", ...types].map((type) => {
              const on = current.type === type;
              return (
                <button
                  key={type || "all"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => apply({ type })}
                  className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors ${
                    on ? "bg-white text-indigo-950" : "border border-white/30 hover:bg-white/10"
                  }`}
                >
                  {type || "All"}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={clearAll}
          disabled={activeCount === 0}
          className="px-4 py-2 rounded-lg font-semibold bg-white/10 hover:bg-white/20 disabled:opacity-40"
        >
          CLEAR FILTERS
        </button>
      </aside>
    </div>
  );
}
