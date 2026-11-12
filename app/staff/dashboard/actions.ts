"use server";

import { refresh } from "next/cache";
import { addCar, deleteCar, updateCar, type NewCar as CarInput } from "@/app/lib/cars";
import { validateCar, type CarFieldErrors } from "@/app/lib/car-validation";
import { LOCATIONS } from "@/app/lib/locations";
import { getStaff } from "@/app/lib/staffAuth";

export type CarFormErrors = CarFieldErrors & { pickupLocation?: string };

export type CarFormState = {
  message: string;
  success: boolean;
  errors: CarFormErrors;
  values: Record<string, string>;
  attempt: number; // changes every submit so the form redraws with the right values
};

/** Old names, kept so any existing imports still work. */
export type AddCarErrors = CarFormErrors;
export type AddCarState = CarFormState;

function readValues(formData: FormData) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  return values;
}

function failed(
  prev: CarFormState,
  values: Record<string, string>,
  message: string,
  errors: CarFormErrors = {}
): CarFormState {
  return { message, success: false, errors, values, attempt: prev.attempt + 1 };
}

/** Shared by add and edit: staff check + validation. Returns the clean car or the state to show. */
async function checkCarForm(
  prev: CarFormState,
  formData: FormData
): Promise<{ car: CarInput; values: Record<string, string> } | { state: CarFormState }> {
  const values = readValues(formData);

  // Only a signed-in staff member can add or change cars.
  if (!(await getStaff())) {
    return { state: failed(prev, values, "Please log in as staff to manage cars.") };
  }

  const result = validateCar(values);
  // Must be one of the places in app/lib/locations.ts.
  const pickupLocation = LOCATIONS.find((place) => place === values.pickupLocation);

  if (result.errors || !pickupLocation) {
    return {
      state: failed(prev, values, "Please fix the highlighted fields.", {
        ...result.errors,
        ...(pickupLocation ? {} : { pickupLocation: "Choose a pickup location." }),
      }),
    };
  }

  return { car: { ...result.car, pickupLocation }, values };
}

// UI-6.1: runs on the server when staff submit the "Add a car" form.
export async function addCarAction(prev: CarFormState, formData: FormData): Promise<CarFormState> {
  const checked = await checkCarForm(prev, formData);
  if ("state" in checked) return checked.state;

  try {
    const car = await addCar(checked.car);
    refresh();
    return {
      message: `Added ${car.year} ${car.make} ${car.model} to the catalog.`,
      success: true,
      errors: {},
      values: {},
      attempt: prev.attempt + 1,
    };
  } catch (error) {
    console.error("Add car error:", error);
    return failed(prev, checked.values, "Could not save the car. Please try again.");
  }
}

/** Runs when staff save the "Edit car" form. carId is bound in by the form. */
export async function updateCarAction(
  carId: string,
  prev: CarFormState,
  formData: FormData
): Promise<CarFormState> {
  if (typeof carId !== "string" || !carId) return failed(prev, {}, "Unknown car.");

  const checked = await checkCarForm(prev, formData);
  if ("state" in checked) return checked.state;

  try {
    const car = await updateCar(carId, checked.car);
    refresh();
    return {
      message: `Saved ${car.year} ${car.make} ${car.model}.`,
      success: true,
      errors: {},
      values: checked.values,
      attempt: prev.attempt + 1,
    };
  } catch (error) {
    console.error("Update car error:", error);
    return failed(prev, checked.values, "Could not save changes. The car may have been deleted.");
  }
}

/** Runs when staff confirm "Delete" on a car card. */
export async function deleteCarAction(carId: string): Promise<{ ok: boolean; message: string }> {
  if (!(await getStaff())) return { ok: false, message: "Please log in as staff to delete cars." };
  if (typeof carId !== "string" || !carId) return { ok: false, message: "Unknown car." };

  try {
    await deleteCar(carId);
    refresh();
    return { ok: true, message: "Car deleted." };
  } catch (error) {
    console.error("Delete car error:", error);
    return { ok: false, message: "Could not delete the car. It may already be gone." };
  }
}