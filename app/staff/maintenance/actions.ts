"use server";

import { refresh } from "next/cache";
import { readCars, writeCars } from "@/lib/cars";
import { clearCar, flagCar } from "@/lib/maintenance";

// UI-4.1: runs on the server when staff flag a car or mark it as fixed.
export async function flagMaintenanceAction(formData: FormData) {
  const cars = await readCars();
  await writeCars(flagCar(cars, String(formData.get("id")), String(formData.get("reason")), String(formData.get("level"))));
  refresh();
}

export async function clearMaintenanceAction(formData: FormData) {
  const cars = await readCars();
  await writeCars(clearCar(cars, String(formData.get("id"))));
  refresh();
}