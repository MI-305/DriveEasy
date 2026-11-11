"use server";

import { refresh } from "next/cache";
import { addCar } from "@/lib/cars";
import { validateCar, type CarFieldErrors } from "@/lib/car-validation";

export type AddCarState = {
  message: string;
  success: boolean;
  errors: CarFieldErrors;
  values: Record<string, string>;
  attempt: number; // changes every submit so the form redraws with the right values
};

// UI-6.1: runs on the server when staff submit the "Add car" form.
// TODO (UA-1.4 / UI-1): check that the user is logged in as staff once login is connected.
export async function addCarAction(prev: AddCarState, formData: FormData): Promise<AddCarState> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }

  const result = validateCar(values);
  if (result.errors) {
    return {
      message: "Please fix the highlighted fields.",
      success: false,
      errors: result.errors,
      values,
      attempt: prev.attempt + 1,
    };
  }

  const car = await addCar(result.car);
  refresh(); 
  return {
    message: `Added ${car.year} ${car.make} ${car.model} to the catalog.`,
    success: true,
    errors: {},
    values: {},
    attempt: prev.attempt + 1,
  };
}