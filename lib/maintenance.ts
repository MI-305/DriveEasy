// UI-4: This part is for the maintenance alert features
// These functions only change a list of cars in memory. The server action loads the
// cars, calls one of these, and saves the result, so this file is easy to test.
import type { Car } from "./cars";

export const MAINTENANCE_REASONS = [
  "Oil change",
  "Brakes",
  "Tires",
  "Low gas",
  "Check engine light",
  "Cleaning",
  "Other",
] as const;
export const MAINTENANCE_LEVELS = ["Immediate", "Non-immediate"] as const;

export type MaintenanceInfo = {
  reason: (typeof MAINTENANCE_REASONS)[number];
  level: (typeof MAINTENANCE_LEVELS)[number];
  flaggedAt: string;
};
export type CarWithMaintenance = Car & { maintenance?: MaintenanceInfo };

// UI-4.1: mark a car as needing maintenance. Its status becomes "Maintenance".
export function flagCar(
  cars: CarWithMaintenance[],
  id: string,
  reason: string,
  level: string,
  now: Date = new Date(),
): CarWithMaintenance[] {
  if (!MAINTENANCE_REASONS.includes(reason as MaintenanceInfo["reason"])) throw new Error("Unknown maintenance reason.");
  if (!MAINTENANCE_LEVELS.includes(level as MaintenanceInfo["level"])) throw new Error("Unknown maintenance level.");
  if (!cars.some((car) => car.id === id)) throw new Error("Car not found.");

  return cars.map((car) =>
    car.id === id
      ? {
          ...car,
          status: "Maintenance",
          maintenance: {
            reason: reason as MaintenanceInfo["reason"],
            level: level as MaintenanceInfo["level"],
            flaggedAt: now.toISOString(),
          },
        }
      : car,
  );
}

// UI-4.1: the car was fixed, so it is available again.
export function clearCar(cars: CarWithMaintenance[], id: string): CarWithMaintenance[] {
  if (!cars.some((car) => car.id === id)) throw new Error("Car not found.");
  return cars.map((car) => {
    if (car.id !== id) return car;
    const { maintenance: _cleared, ...rest } = car; // eslint-disable-line @typescript-eslint/no-unused-vars
    return { ...rest, status: "Available" };
  });
}

// UI-4.2: cars that need maintenance. Immediate ones first, then the oldest flags first.
export function maintenanceAlerts(cars: CarWithMaintenance[]): CarWithMaintenance[] {
  return cars
    .filter((car) => car.maintenance)
    .sort((a, b) => {
      const levelOrder = MAINTENANCE_LEVELS.indexOf(a.maintenance!.level) - MAINTENANCE_LEVELS.indexOf(b.maintenance!.level);
      return levelOrder !== 0 ? levelOrder : a.maintenance!.flaggedAt.localeCompare(b.maintenance!.flaggedAt);
    });
}