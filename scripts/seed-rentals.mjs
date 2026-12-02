// Adds sample bookings for testing Rental History, Rental Activity, payments and car availability.
// The four situations that decide availability each get their own car (you need at least 4),
// and the rest share cars where they don't change the result. Then a checklist
// of what you should see is printed. For development only.
//
// Run from the project folder:  node --env-file=.env scripts/seed-rentals.mjs
//   (adds them to the "Simply" account; to use another account, put its username at the end)
// Undo (all samples):           node --env-file=.env scripts/seed-rentals.mjs --remove
// Clear EVERY booking on the account (samples and real ones, can't be undone):
//                               node --env-file=.env scripts/seed-rentals.mjs --clear
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const TAG = "SEED-RENTAL"; // stored in confirmationCode so the samples can be found and removed
const DEFAULT_USERNAME = "Simply";
const SITE = "http://localhost:3000";

try {
  if (process.argv.includes("--clear")) {
    const username = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? DEFAULT_USERNAME;
    const { count } = await db.booking.deleteMany({ where: { customerUsername: username } });
    console.log(`Deleted all ${count} booking(s) for "${username}".`);
  } else if (process.argv.includes("--remove")) {
    const { count } = await db.booking.deleteMany({
      // paymentMethod: older versions of this script tagged samples there
      where: { OR: [{ confirmationCode: TAG }, { paymentMethod: TAG }] },
    });
    console.log(`Removed ${count} sample booking(s).`);
  } else {
    const cars = await db.car.findMany({ where: { status: "Available" }, orderBy: { createdAt: "asc" } });
    const username = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? DEFAULT_USERNAME;
    const customer = await db.customer.findUnique({ where: { username } });

    if (cars.length === 0 || !customer) {
      console.log(
        cars.length === 0
          ? "Add at least one available car first."
          : `No customer with the username "${username}". Usernames are case-sensitive.`
      );
      process.exitCode = 1;
    } else {
      // ---- Dates, worked out from today in Toronto time ----
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
      const day = (offset) => {
        const d = new Date(`${today}T00:00:00Z`); // @db.Date columns are stored as midnight UTC
        d.setUTCDate(d.getUTCDate() + offset);
        return d;
      };
      const ymd = (offset) => day(offset).toISOString().slice(0, 10);
      const noonOn = (offset) => new Date(day(offset).getTime() + 17 * 3_600_000); // ~noon Toronto time
      const now = Date.now();

      // ---- The situations. `slot` = which car (1st..4th) it goes on. ----
      // Slots 0-3 each decide availability. The others share a car without changing the result:
      // the expired hold goes on the "booked later" car (both leave it shown today), and the
      // returned / cancelled ones are in the past, so they never block a car.
      const scenarios = [
        { key: "late", slot: 0, pickup: -5, ret: -1, status: "Confirmed" },
        { key: "rented", slot: 1, pickup: -1, ret: 1, status: "Confirmed" }, // due back tomorrow (tests the reminder email)
        { key: "held", slot: 2, pickup: 0, ret: 3, status: "Pending", codeExpiresAt: new Date(now + 10 * 60_000) },
        { key: "upcoming", slot: 3, pickup: 5, ret: 8, status: "Confirmed" },
        { key: "expiredHold", slot: 3, pickup: 0, ret: 2, status: "Pending", codeExpiresAt: new Date(now - 60_000) },
        { key: "returned", slot: 0, pickup: -15, ret: -11, status: "Returned", returnedAt: noonOn(-11) },
        { key: "returnedLate", slot: 1, pickup: -20, ret: -17, status: "Returned", returnedAt: noonOn(-15) },
        { key: "cancelled", slot: 2, pickup: -30, ret: -27, status: "Cancelled" },
      ];

      const carFor = {};
      const data = scenarios.map((s) => {
        const car = cars[s.slot % cars.length];
        carFor[s.key] = car;
        const rate = Number(car.dailyRate.toString());
        return {
          customerUsername: customer.username,
          carId: car.id,
          pickupDate: day(s.pickup),
          returnDate: day(s.ret),
          pickupLocation: car.pickupLocation,
          dropoffLocation: car.pickupLocation,
          dailyRate: rate,
          totalPrice: Math.round(rate * (s.ret - s.pickup) * 100) / 100,
          status: s.status,
          confirmationCode: TAG,
          codeExpiresAt: s.codeExpiresAt ?? null,
          confirmedAt: s.status === "Confirmed" || s.status === "Returned" ? day(s.pickup - 2) : null,
          returnedAt: s.returnedAt ?? null,
        };
      });
      await db.booking.createMany({ data });

      // ---- Checklist ----
      const name = (key) => {
        const c = carFor[key];
        return `${c.year} ${c.make} ${c.model}`;
      };
      const line = (text = "") => console.log(text);

      line(`Added ${data.length} sample bookings for "${customer.username}" across ${Math.min(cars.length, 4)} car(s).`);
      if (cars.length < 4) {
        line(`\n!! You only have ${cars.length} available car(s), so some situations share a car and the`);
        line(`   checklist below won't match exactly. Add cars in the staff catalog (4+), then run`);
        line(`   --remove and this script again.`);
      }

      line("\n=== 1. Customer search (log in as " + customer.username + ") ===");
      line(`${SITE}/customer/dashboard   (leave the date empty = today, ${ymd(0)})`);
      line(`  HIDDEN  ${name("late")}  - late, never returned`);
      line(`  HIDDEN  ${name("rented")}  - rented ${ymd(-1)} to ${ymd(1)}`);
      line(`  HIDDEN  ${name("held")}  - on hold for 10 minutes (until about ${new Date(now + 10 * 60_000).toLocaleTimeString("en-CA", { timeZone: "America/Toronto", hour: "numeric", minute: "2-digit" })})`);
      line(`  SHOWN   ${name("upcoming")}  - only booked later (${ymd(5)} to ${ymd(8)}); it also has an expired hold for today, which doesn't count`);

      line(`\nNow search with Pick-up date = ${ymd(1)}:`);
      line(`  SHOWN   ${name("rented")}  - ${ymd(1)} is its return day, so it's free again`);
      line(`  HIDDEN  ${name("late")}  - still out until staff mark it returned`);
      line(`\nNow search with Pick-up date = ${ymd(5)}:`);
      line(`  HIDDEN  ${name("upcoming")}  - booked from that day`);
      line(`\nWait 10 minutes, search today again:`);
      line(`  SHOWN   ${name("held")}  - the hold expired`);

      line("\n=== 2. Staff car catalog (log in as staff) ===");
      line(`  ${name("late")}: Rented · late (red), "Rented by ${customer.username} ... (late)"`);
      line(`  ${name("rented")}: Rented (blue)`);
      line(`  ${name("held")}: On hold (grey), "(waiting for their code)" - Available after 10 min`);
      line(`  ${name("upcoming")}: Available (green), "Next booking: ${customer.username} · ..."`);

      line("\n=== 3. Staff Rental Activity ===");
      line(`${SITE}/staff/rental-activity`);
      line(`  Late 1, Currently rented 1, Returned 2 (plus any real bookings)`);
      line(`  Press MARK RETURNED on ${name("late")} -> it appears in the customer search again`);

      line("\n=== 4. Customer Rental History ===");
      line(`${SITE}/customer/dashboard/rentals`);
      line(`  Active: late + rented   Upcoming: ${name("upcoming")}   Past: 2 completed + 1 cancelled`);
      line(`  (Pending bookings, including the hold, don't show there)`);

      const confirmed = await db.booking.findMany({
        where: { confirmationCode: TAG, customerUsername: customer.username, status: "Confirmed" },
        include: { car: { select: { year: true, make: true, model: true } } },
        orderBy: { pickupDate: "asc" },
      });
      line("\n=== 5. Payment (confirmed bookings) ===");
      for (const b of confirmed) {
        line(`  ${b.car.year} ${b.car.make} ${b.car.model}: ${SITE}/customer/bookings/${b.id}`);
      }
    }
  }
} finally {
  await db.$disconnect();
}
