import { db } from "@/app/lib/db";
import type { MaintenanceInfo } from "@/app/lib/maintenance";

/** A car as the pages see it (plain values only, safe to pass to client components). */
export type Car = {
  id: string;
  make: string;
  model: string;
  year: number;
  category: string;
  transmission: string;
  seats: number;
  dailyRate: number;
  pickupLocation: string;
  imageUrl: string | null;
  description: string | null;
  status: string; // "Available" or "Maintenance"
  maintenance?: MaintenanceInfo;
};

/** What the add / edit car form saves. */
export type NewCar = Pick<
  Car,
  "make" | "model" | "year" | "category" | "transmission" | "seats" | "dailyRate" | "pickupLocation"
> & {
  imageUrl?: string | null;
  description?: string | null;
};

type CarRow = Omit<Car, "dailyRate" | "maintenance"> & {
  dailyRate: { toString(): string }; // Prisma Decimal
  maintenanceReason: string | null;
  maintenanceLevel: string | null;
  maintenanceFlaggedAt: Date | null;
};

/** Turns a database row into a Car (Decimal becomes a number, maintenance columns become one object). */
export function toCar(row: CarRow): Car {
  const { maintenanceReason, maintenanceLevel, maintenanceFlaggedAt } = row;
  return {
    id: row.id,
    make: row.make,
    model: row.model,
    year: row.year,
    category: row.category,
    transmission: row.transmission,
    seats: row.seats,
    dailyRate: Number(row.dailyRate.toString()),
    pickupLocation: row.pickupLocation,
    imageUrl: row.imageUrl,
    description: row.description,
    status: row.status,
    ...(maintenanceReason && maintenanceLevel && maintenanceFlaggedAt
      ? {
          maintenance: {
            reason: maintenanceReason as MaintenanceInfo["reason"],
            level: maintenanceLevel as MaintenanceInfo["level"],
            flaggedAt: maintenanceFlaggedAt.toISOString(),
          },
        }
      : {}),
  };
}

/** The columns the add / edit form controls (never status or maintenance). */
function toCarData(input: NewCar) {
  return {
    make: input.make,
    model: input.model,
    year: input.year,
    category: input.category,
    transmission: input.transmission,
    seats: input.seats,
    dailyRate: input.dailyRate,
    pickupLocation: input.pickupLocation,
    imageUrl: input.imageUrl || null,
    description: input.description || null,
  };
}

// The one rule for what customers can see.
const AVAILABLE = { status: "Available" };

// ---- Staff ----

export async function readCars(): Promise<Car[]> {
  const rows = await db.car.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(toCar);
}

export async function addCar(input: NewCar): Promise<Car> {
  const row = await db.car.create({ data: toCarData(input) });
  return toCar(row);
}

/** Changes a car's details. Status and maintenance are left alone. Throws if the car doesn't exist. */
export async function updateCar(id: string, input: NewCar): Promise<Car> {
  const row = await db.car.update({ where: { id }, data: toCarData(input) });
  return toCar(row);
}

/** Removes a car for good. Throws if the car doesn't exist. */
export async function deleteCar(id: string): Promise<void> {
  await db.car.delete({ where: { id } });
}

// ---- Customers (cars in maintenance never appear here) ----

export async function readAvailableCars(
  filter: { category?: string; pickupLocation?: string } = {}
): Promise<Car[]> {
  const rows = await db.car.findMany({
    where: {
      ...AVAILABLE,
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.pickupLocation ? { pickupLocation: filter.pickupLocation } : {}),
    },
    orderBy: { dailyRate: "asc" },
  });
  return rows.map(toCar);
}

/** Categories that exist among available cars, for the Type dropdown. */
export async function readAvailableCategories(): Promise<string[]> {
  const rows = await db.car.findMany({
    where: AVAILABLE,
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((row) => row.category);
}

export async function readAvailableCar(id: string): Promise<Car | null> {
  const row = await db.car.findFirst({ where: { id, ...AVAILABLE } });
  return row ? toCar(row) : null;
}