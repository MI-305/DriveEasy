"use client";

import { useState } from "react";
import { CITIES, LOCATION_INFO, isLocation, shortLocationName } from "@/app/lib/locations";

// ---- City chips + branch cards ----

type PickerProps = {
  /** Selected location string, or "" for none / anywhere. */
  value: string;
  onChange: (value: string) => void;
  /** Adds an "Anywhere" chip that clears the choice (for search filters). */
  allowAny?: boolean;
  /** Optional "N cars available" per location. */
  counts?: Record<string, number>;
  /** City to show first when nothing is selected yet. */
  startCity?: string;
  /** Label for screen readers, e.g. "Pick-up location". */
  label: string;
};

/** Pick a city, then one of its branches. Choosing a city selects its first branch. */
export function LocationPicker({ value, onChange, allowAny, counts, startCity = "", label }: PickerProps) {
  const [city, setCity] = useState(isLocation(value) ? LOCATION_INFO[value].city : startCity);
  const branches = CITIES.find((entry) => entry.city === city)?.locations ?? [];

  const pickCity = (name: string) => {
    setCity(name);
    if (!name) return onChange(""); // "Anywhere"
    const stillInCity = isLocation(value) && LOCATION_INFO[value].city === name;
    if (!stillInCity) onChange(CITIES.find((entry) => entry.city === name)?.locations[0] ?? "");
  };

  const chip = (name: string, text: string) => {
    const on = city === name;
    return (
      <button
        key={name || "any"}
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => pickCity(name)}
        className={`px-4 py-1.5 rounded-full text-base font-semibold transition-colors ${
          on ? "bg-white text-indigo-950" : "border border-white/35 text-white hover:bg-white/10"
        }`}
      >
        {text}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={`${label}: city`} className="flex flex-wrap gap-2">
        {allowAny && chip("", "Anywhere")}
        {CITIES.map((entry) => chip(entry.city, entry.city))}
      </div>

      {branches.length > 0 && (
        <div role="radiogroup" aria-label={`${label}: branch`} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {branches.map((location) => {
            const info = LOCATION_INFO[location];
            const on = value === location;
            const count = counts?.[location];
            return (
              <button
                key={location}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(location)}
                title={location}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                  on ? "border-2 border-indigo-400 bg-indigo-500/20" : "border border-white/20 hover:bg-white/10"
                }`}
              >
                {info.airport ? <PlaneIcon /> : <BuildingIcon />}
                <span className="min-w-0">
                  <span className="block font-semibold text-base leading-tight">{info.branch}</span>
                  {count !== undefined && (
                    <span className={`block text-sm font-normal ${count > 0 ? "text-white/70" : "text-white/40"}`}>
                      {count > 0 ? `${count} car${count === 1 ? "" : "s"} available` : "No cars available"}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---- Drop-off: "Return to the same location" + picker ----

type DropoffProps = {
  same: boolean;
  onSameChange: (same: boolean) => void;
  value: string;
  onChange: (value: string) => void;
  /** The pick-up location, to name it next to the checkbox and start the picker in its city. */
  pickupLocation: string;
};

export function DropoffSection({ same, onSameChange, value, onChange, pickupLocation }: DropoffProps) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-black/30 border border-white/20 font-semibold text-base cursor-pointer">
        <input
          type="checkbox"
          checked={same}
          onChange={(event) => onSameChange(event.target.checked)}
          className="h-5 w-5 accent-indigo-500"
        />
        <span>
          Return to the same location
          {pickupLocation && <span className="font-normal text-white/60"> · {shortLocationName(pickupLocation)}</span>}
        </span>
      </label>

      {!same && (
        <LocationPicker
          label="Drop-off location"
          value={value}
          onChange={onChange}
          startCity={isLocation(pickupLocation) ? LOCATION_INFO[pickupLocation].city : ""}
        />
      )}
    </div>
  );
}

// ---- Ready-made versions for the two forms ----

/** Customer search: pick-up (with "Anywhere" and car counts) and drop-off. */
export function SearchLocations({
  pickupDefault,
  dropoffDefault,
  counts,
}: {
  pickupDefault: string;
  dropoffDefault: string;
  counts?: Record<string, number>;
}) {
  const [pickup, setPickup] = useState(isLocation(pickupDefault) ? pickupDefault : "");
  const [same, setSame] = useState(!isLocation(dropoffDefault));
  const [dropoff, setDropoff] = useState(isLocation(dropoffDefault) ? dropoffDefault : "");

  return (
    <div className="flex flex-col gap-5">
      {/* The search reads these, same names and values as the old dropdowns ("" = any / same). */}
      <input type="hidden" name="pickupLocation" value={pickup} />
      <input type="hidden" name="dropoffLocation" value={same ? "" : dropoff} />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-lg font-semibold mb-2">Pick-up location</legend>
        <LocationPicker label="Pick-up location" value={pickup} onChange={setPickup} allowAny counts={counts} />
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-lg font-semibold mb-2">Drop-off location</legend>
        <DropoffSection same={same} onSameChange={setSame} value={dropoff} onChange={setDropoff} pickupLocation={pickup} />
      </fieldset>
    </div>
  );
}

/** Car page booking form: pick-up is fixed to the car's branch, so only drop-off is chosen. */
export function DropoffChoice({
  pickupLocation,
  defaultValue = "",
  name = "dropoffLocation",
}: {
  pickupLocation: string;
  defaultValue?: string;
  name?: string;
}) {
  const different = isLocation(defaultValue) && defaultValue !== pickupLocation;
  const [same, setSame] = useState(!different);
  const [dropoff, setDropoff] = useState(different ? defaultValue : "");

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-lg font-semibold mb-2">Drop-off location</legend>
      {/* Always sends a real location: the car's own branch unless a different one is picked. */}
      <input type="hidden" name={name} value={same || !dropoff ? pickupLocation : dropoff} />
      <DropoffSection same={same} onSameChange={setSame} value={dropoff} onChange={setDropoff} pickupLocation={pickupLocation} />
    </fieldset>
  );
}

// ---- Icons ----

export function BuildingIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-white/80">
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
      <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
    </svg>
  );
}

export function PlaneIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 text-white/80">
      <path d="M16 10h4a2 2 0 0 1 0 4h-4l-4 7h-3l2-7h-4l-2 2H3l2-4-2-4h2l2 2h4l-2-7h3z" />
    </svg>
  );
}
