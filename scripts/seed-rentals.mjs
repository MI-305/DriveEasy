// Adds 7 sample bookings so both Rental History pages have something to show:
// 2 late, 1 rented, 2 returned (one of them late), 1 upcoming, 1 cancelled.
// The staff page shows the first 5; the customer page shows all 7. For development only.
//
// Run from the project folder:  node --env-file=.env scripts/seed-rentals.mjs
//   (adds them to the "Simply" account; to use another account, put its username at the end)
// Undo (all samples):           node --env-file=.env scripts/seed-rentals.mjs --remove
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const TAG = "SEED-RENTAL"; // stored in paymentMethod so the samples can be found and removed
const DEFAULT_USERNAME = "Simply";

try {
  if (process.argv.includes("--remove")) {
    const { count } = await db.booking.deleteMany({ where: { paymentMethod: TAG } });
    console.log(`Removed ${count} sample booking(s).`);
  } else {
    const car = await db.car.findFirst({ orderBy: { createdAt: "asc" } });
    const username = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? DEFAULT_USERNAME;
    const customer = await db.customer.findUnique({ where: { username } });
    if (!car || !customer) {
      console.log(
        !car
          ? "Add at least one car first."
          : `No customer with the username "${username}". Usernames are case-sensitive.`
      );
      process.exitCode = 1;
    } else {
      // Dates are worked out from today in Toronto time.
      const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
      const day = (offset) => {
        const d = new Date(`${today}T00:00:00Z`); // @db.Date columns are stored as midnight UTC
        d.setUTCDate(d.getUTCDate() + offset);
        return d;
      };
      const noonOn = (offset) => new Date(day(offset).getTime() + 17 * 3_600_000); // ~noon Toronto time

      const rate = Number(car.dailyRate.toString());
      const booking = (pickupOffset, returnOffset, extra = {}) => ({
        customerUsername: customer.username,
        carId: car.id,
        pickupDate: day(pickupOffset),
        returnDate: day(returnOffset),
        pickupLocation: car.pickupLocation,
        dropoffLocation: car.pickupLocation,
        dailyRate: rate,
        totalPrice: Math.round(rate * (returnOffset - pickupOffset) * 100) / 100,
        paymentMethod: TAG,
        status: "Confirmed",
        confirmedAt: day(pickupOffset - 2),
        ...extra,
      });

      await db.booking.createMany({
        data: [
          booking(-7, -3), // late by 3 days
          booking(-5, -1), // late by 1 day
          booking(-1, 2), // rented, due in 2 days
          booking(-15, -11, { status: "Returned", returnedAt: noonOn(-11) }), // returned on time
          booking(-20, -17, { status: "Returned", returnedAt: noonOn(-15) }), // returned 2 days late
          booking(5, 8), // upcoming, pick up in 5 days
          booking(-30, -27, { status: "Cancelled", confirmedAt: null }), // cancelled
        ],
      });
      console.log(`Added 7 sample bookings for the ${car.year} ${car.make} ${car.model} and customer "${customer.username}".`);
    }
  }
} finally {
  await db.$disconnect();
}
