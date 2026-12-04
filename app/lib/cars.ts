import { db } from "@/app/lib/db";
import type { MaintenanceInfo } from "@/app/lib/maintenance";
import { formatDay, holdsCar, overlaps, parseDay, todayInToronto } from "@/app/lib/booking-rules";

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
  booking?: CarBooking; // staff catalog only: the car's current or next booking
};

/** A car's current or next booking, shown on the staff catalog. */
export type CarBooking = {
  kind: "rented" | "held" | "upcoming"; // rented/held = has the car today; upcoming = later dates
  pending: boolean; // still waiting for the customer's emailed code
  late: boolean; // picked up, past its return date, not marked returned yet
  customer: string;
  pickupDate: string; // YYYY-MM-DD
  returnDate: string; // YYYY-MM-DD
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

// ---- Which cars are taken (same rules as the booking form in booking-rules.ts) ----

const DAY_MS = 24 * 60 * 60 * 1000;

type HoldingBooking = {
  carId: string;
  status: string;
  customerUsername: string;
  pickupDate: Date;
  returnDate: Date;
  codeExpiresAt: Date | null;
};

/** Pending and confirmed bookings that still hold their car (holdsCar: the booking form's rule). */
async function readHoldingBookings(now = new Date()): Promise<HoldingBooking[]> {
  const rows = await db.booking.findMany({
    where: { status: { in: ["Pending", "Confirmed"] } },
    select: {
      carId: true,
      status: true,
      customerUsername: true,
      pickupDate: true,
      returnDate: true,
      codeExpiresAt: true,
    },
    orderBy: { pickupDate: "asc" },
  });
  return rows.filter((booking) => holdsCar(booking, now));
}

/** Picked up, past its return date, and not marked returned: the car is still out. */
const isLate = (booking: HoldingBooking, today: Date) =>
  booking.status === "Confirmed" && booking.returnDate <= today;

/**
 * Does this booking take the car on `day`? Uses the booking form's overlap rule
 * (the return day is free), plus late rentals, which keep the car until staff mark it returned.
 */
function takesCarOn(booking: HoldingBooking, day: Date, today: Date) {
  return overlaps(booking, { pickupDate: day, returnDate: new Date(day.getTime() + DAY_MS) }) || isLate(booking, today);
}

const todayDate = () => parseDay(todayInToronto()) as Date;

// The rule for the customer catalog, apart from bookings: not in maintenance.
const AVAILABLE = { status: "Available" };

// ---- Staff ----

/** Every car, with its current or next booking so staff can see when it's out. */
export async function readCars(): Promise<Car[]> {
  const [rows, holding] = await Promise.all([
    db.car.findMany({ orderBy: { createdAt: "desc" } }),
    readHoldingBookings(),
  ]);
  const today = todayDate();

  return rows.map((row) => {
    const car = toCar(row);
    const mine = holding.filter((b) => b.carId === row.id); // already sorted by pickup date
    const current = mine.find((b) => takesCarOn(b, today, today));
    const next = current ?? mine.find((b) => b.pickupDate > today);
    if (!next) return car;

    return {
      ...car,
      booking: {
        kind: current ? (current.status === "Pending" ? "held" : "rented") : "upcoming",
        pending: next.status === "Pending",
        // Same rule as Rental Activity: late only once the return date has passed (due today isn't late).
        late: next.status === "Confirmed" && next.returnDate < today,
        customer: next.customerUsername,
        pickupDate: formatDay(next.pickupDate),
        returnDate: formatDay(next.returnDate),
      },
    };
  });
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

// ---- Customers ----
// Cars in maintenance never appear. Cars taken on the customer's pick-up date (or today,
// if they didn't choose one) are left out of the search. The booking form itself still
// checks the full dates (assertCarFree in bookings.ts), so the car page stays open.

export async function readAvailableCars(
  filter: { category?: string; pickupLocation?: string; pickupDate?: string } = {}
): Promise<Car[]> {
  const today = todayDate();
  const chosen = filter.pickupDate ? parseDay(filter.pickupDate) : null;
  const day = chosen && chosen > today ? chosen : today;

  const taken = new Set(
    (await readHoldingBookings()).filter((b) => takesCarOn(b, day, today)).map((b) => b.carId)
  );

  const rows = await db.car.findMany({
    where: {
      ...AVAILABLE,
      ...(taken.size > 0 ? { id: { notIn: [...taken] } } : {}),
      ...(filter.category ? { category: filter.category } : {}),
      ...(filter.pickupLocation ? { pickupLocation: filter.pickupLocation } : {}),
    },
    orderBy: { dailyRate: "asc" },
  });
  return rows.map(toCar);
}

/** Categories that exist among cars not in maintenance, for the Type dropdown. */
export async function readAvailableCategories(): Promise<string[]> {
  const rows = await db.car.findMany({
    where: AVAILABLE,
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((row) => row.category);
}

/** One car for the customer's car page, or null if it's in maintenance or doesn't exist. */
export async function readAvailableCar(id: string): Promise<Car | null> {
  const row = await db.car.findFirst({ where: { id, ...AVAILABLE } });
  return row ? toCar(row) : null;
}

// ---- Staff: maintenance alerts (for the banner on the staff dashboard) ----

/** One flagged car, as the dashboard banner shows it. */
export type MaintenanceAlert = {
  carId: string;
  carTitle: string;
  pickupLocation: string;
  reason: string;
  immediate: boolean;
  flaggedAt: string; // ISO time
};

/**
 * Every car flagged for maintenance: immediate ones first, then the ones waiting longest.
 * A car counts as flagged when it has a reason, a level and a flagged time (same rule as toCar).
 */
export async function readMaintenanceAlerts(): Promise<MaintenanceAlert[]> {
  const rows = await db.car.findMany({
    where: {
      status: "Maintenance",
      maintenanceReason: { not: null },
      maintenanceLevel: { not: null },
      maintenanceFlaggedAt: { not: null },
    },
    select: {
      id: true,
      year: true,
      make: true,
      model: true,
      pickupLocation: true,
      maintenanceReason: true,
      maintenanceLevel: true,
      maintenanceFlaggedAt: true,
    },
    orderBy: { maintenanceFlaggedAt: "asc" },
  });

  const alerts = rows.map((row) => ({
    carId: row.id,
    carTitle: `${row.year} ${row.make} ${row.model}`,
    pickupLocation: row.pickupLocation,
    reason: row.maintenanceReason ?? "",
    // "Immediate" vs "Non-immediate" (case-insensitive, in case the stored spelling differs).
    immediate: (row.maintenanceLevel ?? "").trim().toLowerCase() === "immediate",
    flaggedAt: (row.maintenanceFlaggedAt as Date).toISOString(),
  }));

  // Immediate first; the sort is stable, so each level stays oldest-flagged first.
  return alerts.sort((a, b) => Number(b.immediate) - Number(a.immediate));
}
