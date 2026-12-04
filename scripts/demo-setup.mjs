// Gets the app ready for recording the demo video, and puts everything back afterwards.
//
// Run from the project folder:
//   Set up:   node --env-file=.env scripts/demo-setup.mjs
//             (sample rentals go on the "Simply" account; for another account, put its username at the end)
//   Undo:     node --env-file=.env scripts/demo-setup.mjs --reset
//
// Set up does two things:
//   1. Runs seed-rentals.mjs, so there are late, rented, upcoming and returned rentals to show.
//   2. Flags one car for "Immediate" maintenance (like the FLAG button), so it shows in the red banner
//      and on the Maintenance Alerts page. Like any flagged car, it's hidden from customers until reset.
// Undo removes the sample rentals and puts that car's maintenance back exactly as it was.
// Real bookings and other cars are never touched.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const SEED_SCRIPT = fileURLToPath(new URL("./seed-rentals.mjs", import.meta.url));
// Remembers which car was flagged, and how it was before, so --reset can restore it.
const STATE_FILE = fileURLToPath(new URL("./.demo-state.json", import.meta.url));
// Same as the FLAG button (flagCar in app/lib/maintenance.ts): status "Maintenance" plus the three alert fields.
const DEMO_FLAG = { status: "Maintenance", maintenanceReason: "Brakes", maintenanceLevel: "Immediate" };

const reset = process.argv.includes("--reset");
const username = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const db = new PrismaClient();

/** Runs seed-rentals.mjs with the given extra arguments, showing its output here. */
function runSeed(args) {
  const result = spawnSync(process.execPath, [SEED_SCRIPT, ...args], { stdio: "inherit", env: process.env });
  if (result.status !== 0) throw new Error("seed-rentals.mjs did not finish. See the message above.");
}

try {
  if (reset) {
    console.log("=== Removing sample rentals ===");
    runSeed(["--remove"]);

    console.log("\n=== Restoring the flagged car ===");
    if (!existsSync(STATE_FILE)) {
      console.log("Nothing to restore (no car was flagged by this script).");
    } else {
      const saved = JSON.parse(readFileSync(STATE_FILE, "utf8"));
      const car = await db.car.findUnique({ where: { id: saved.carId } });
      if (!car) {
        console.log("That car no longer exists, so there's nothing to restore.");
      } else {
        await db.car.update({
          where: { id: saved.carId },
          data: {
            status: saved.before.status ?? "Available",
            maintenanceReason: saved.before.maintenanceReason,
            maintenanceLevel: saved.before.maintenanceLevel,
            maintenanceFlaggedAt: saved.before.maintenanceFlaggedAt ? new Date(saved.before.maintenanceFlaggedAt) : null,
          },
        });
        console.log(`Restored ${car.year} ${car.make} ${car.model} to how it was before the demo.`);
      }
      rmSync(STATE_FILE);
    }
    console.log("\nAll done. The app is back to normal.");
  } else {
    console.log("=== 1. Adding sample rentals ===");
    runSeed(username ? [username] : []);

    console.log("\n=== 2. Flagging a car for immediate maintenance ===");
    if (existsSync(STATE_FILE)) {
      console.log("A car is already flagged from an earlier run. Run with --reset first to start over.");
    } else {
      // Prefer the newest car with no flag, so it isn't one of the cars the sample rentals use.
      const car = await db.car.findFirst({
        where: { status: "Available", maintenanceFlaggedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (!car) {
        console.log("No unflagged available car found, so the banner step was skipped.");
      } else {
        writeFileSync(
          STATE_FILE,
          JSON.stringify(
            {
              carId: car.id,
              before: {
                status: car.status,
                maintenanceReason: car.maintenanceReason,
                maintenanceLevel: car.maintenanceLevel,
                maintenanceFlaggedAt: car.maintenanceFlaggedAt?.toISOString() ?? null,
              },
            },
            null,
            2
          )
        );
        await db.car.update({ where: { id: car.id }, data: { ...DEMO_FLAG, maintenanceFlaggedAt: new Date() } });
        console.log(`Flagged ${car.year} ${car.make} ${car.model}: Brakes, Immediate.`);
      }
    }

    console.log("\n=== Ready to record ===");
    console.log("- Staff dashboard: red maintenance banner and RENTAL ACTIVITY · LATE button");
    console.log(`- Customer "${username ?? "Simply"}": red RENTAL HISTORY · LATE button, active, upcoming and past rentals`);
    console.log("\nWhen you're done:  node --env-file=.env scripts/demo-setup.mjs --reset");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
