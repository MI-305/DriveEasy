// UI-4: This part is for the maintenance alert features.
// These functions now read and write the Car table directly.
import { db } from "@/app/lib/db";
import { toCar, type Car } from "@/app/lib/cars";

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
export type CarWithMaintenance = Car;

// UI-4.1: mark a car as needing maintenance. Its status becomes "Maintenance",
// which also hides it from the customer catalog.
export async function flagCar(id: string, reason: string, level: string, now: Date = new Date()) {
  if (!MAINTENANCE_REASONS.includes(reason as MaintenanceInfo["reason"])) throw new Error("Unknown maintenance reason.");
  if (!MAINTENANCE_LEVELS.includes(level as MaintenanceInfo["level"])) throw new Error("Unknown maintenance level.");

  const { count } = await db.car.updateMany({
    where: { id },
    data: {
      status: "Maintenance",
      maintenanceReason: reason,
      maintenanceLevel: level,
      maintenanceFlaggedAt: now,
    },
  });
  if (count === 0) throw new Error("Car not found.");
}

// UI-4.1: the car was fixed, so it is available again.
export async function clearCar(id: string) {
  const { count } = await db.car.updateMany({
    where: { id },
    data: {
      status: "Available",
      maintenanceReason: null,
      maintenanceLevel: null,
      maintenanceFlaggedAt: null,
    },
  });
  if (count === 0) throw new Error("Car not found.");
}

// UI-4.2: cars that need maintenance. Immediate ones first, then the oldest flags first.
export async function maintenanceAlerts(): Promise<Car[]> {
  const rows = await db.car.findMany({ where: { status: "Maintenance" } });
  return rows
    .map(toCar)
    .filter((car) => car.maintenance)
    .sort((a, b) => {
      const levelOrder =
        MAINTENANCE_LEVELS.indexOf(a.maintenance!.level) - MAINTENANCE_LEVELS.indexOf(b.maintenance!.level);
      return levelOrder !== 0 ? levelOrder : a.maintenance!.flaggedAt.localeCompare(b.maintenance!.flaggedAt);
    });
}
