// Shared by the customer catalog pages.
import type { Car } from "@/app/lib/cars";
import { isLocation } from "@/app/lib/locations";

// The car search is the customer dashboard, and a single car opens under it: /customer/dashboard/<id>.
export const SEARCH_PATH = "/customer/dashboard";
export const CAR_PATH = SEARCH_PATH;

export type CatalogFilters = {
  type: string; // "" = all types
  pickup: string; // YYYY-MM-DD or ""
  pickupLocation: string; // "" = any location
  dropoffLocation: string; // "" = same as pick-up
};

type RawParams = Record<string, string | string[] | undefined>;

/** Reads the search form values from the URL and throws away anything unexpected. */
export function readFilters(params: RawParams): CatalogFilters {
  const pick = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };

  const pickup = pick("pickup");
  const pickupLocation = pick("pickupLocation");
  const dropoffLocation = pick("dropoffLocation");

  return {
    type: pick("type"),
    pickup: /^\d{4}-\d{2}-\d{2}$/.test(pickup) ? pickup : "",
    pickupLocation: isLocation(pickupLocation) ? pickupLocation : "",
    dropoffLocation: isLocation(dropoffLocation) ? dropoffLocation : "",
  };
}

export const carTitle = (car: Pick<Car, "year" | "make" | "model">) => `${car.year} ${car.make} ${car.model}`;

export const formatRate = (rate: number) => `$${rate.toFixed(2)}/day`;