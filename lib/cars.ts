// UI-6.1: Car catalog storage (this is for the server only)
// Cars are saved in data/cars.json for now. When the real database (UA-1.4) is ready,
// only readCars() and writeCars() need to change.
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NewCar } from "./car-validation";

export type Car = NewCar & {
  id: string;
  status: "Available" | "Rented" | "Maintenance";
  createdAt: string;
};

function dataFile(): string {
  return process.env.CARS_FILE ?? path.join(process.cwd(), "data", "cars.json");
}

export async function readCars(): Promise<Car[]> {
  try {
    return JSON.parse(await readFile(/*turbopackIgnore: true*/ dataFile(), "utf8")) as Car[];
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return []; // no cars saved yet
    throw err;
  }
}

export async function writeCars(cars: Car[]): Promise<void> {
  await mkdir(/*turbopackIgnore: true*/ path.dirname(dataFile()), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ dataFile(), JSON.stringify(cars, null, 2));
}

export async function addCar(input: NewCar): Promise<Car> {
  const car: Car = {
    ...input,
    id: randomUUID(),
    status: "Available",
    createdAt: new Date().toISOString(),
  };
  const cars = await readCars();
  cars.push(car);
  await writeCars(cars);
  return car;
}