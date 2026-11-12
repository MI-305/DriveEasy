// Quick test for UI-4. Run with: node scripts/test-maintenance.mjs
import { flagCar, clearCar, maintenanceAlerts } from "../lib/maintenance.ts";

const car = (id) => ({ id, make: "Toyota", model: id, year: 2024, status: "Available" });
let cars = [car("A"), car("B"), car("C")];

cars = flagCar(cars, "A", "Oil change", "Non-immediate", new Date("2026-11-01"));
cars = flagCar(cars, "B", "Brakes", "Immediate", new Date("2026-11-05"));
console.log("Flagged car marked Maintenance:  ", cars[0].status === "Maintenance");
console.log("Reason and urgency saved:        ", cars[0].maintenance.reason === "Oil change" && cars[0].maintenance.level === "Non-immediate");

const alerts = maintenanceAlerts(cars);
console.log("Only flagged cars in alerts:     ", alerts.length === 2);
console.log("Immediate alerts listed first:   ", alerts[0].id === "B");

cars = clearCar(cars, "A");
console.log("Fixed car is Available again:    ", cars[0].status === "Available" && !cars[0].maintenance);

let rejected = false;
try { flagCar(cars, "C", "Not a reason", "Immediate"); } catch { rejected = true; }
console.log("Unknown reason rejected:         ", rejected);