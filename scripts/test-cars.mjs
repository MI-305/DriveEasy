// Quick test for UI-6.1. Run with: node scripts/test-cars.mjs
// Uses a temporary file, so it never touches your real data/cars.json.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const tempDir = mkdtempSync(path.join(tmpdir(), "driveeasy-"));
process.env.CARS_FILE = path.join(tempDir, "cars.json");

const { validateCar } = await import("../lib/car-validation.ts");
const { addCar, readCars } = await import("../lib/cars.ts");

const good = {
  make: "Toyota", model: "Corolla", year: "2024", category: "Sedan",
  transmission: "Automatic", seats: "5", dailyRate: "59.99", imageUrl: "", description: "",
};

const ok = validateCar(good);
console.log("Valid car accepted:         ", ok.car !== undefined);

const bad = validateCar({ ...good, make: "", year: "1800", dailyRate: "-5" });
console.log("Invalid car rejected:       ", bad.errors !== undefined);
console.log("  errors:", bad.errors);

console.log("Catalog starts empty:       ", (await readCars()).length === 0);
const saved = await addCar(ok.car);
const cars = await readCars();
console.log("Car saved to catalog:       ", cars.length === 1 && cars[0].id === saved.id);
console.log("New car marked Available:   ", cars[0].status === "Available");

rmSync(tempDir, { recursive: true, force: true });