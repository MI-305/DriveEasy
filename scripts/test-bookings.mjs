// Quick test for UA-2.1. Run with: node scripts/test-bookings.mjs
import { validateBookingDates, overlaps, holdsCar, totalPrice, parseDay } from "../app/lib/booking-rules.ts";

const today = "2026-12-01";
const day = (s) => parseDay(s);

const ok = validateBookingDates({ pickupDate: "2026-12-05", returnDate: "2026-12-08" }, today);
console.log("Valid dates accepted:            ", ok.dates !== undefined);
console.log("Counts 3 rental days:            ", ok.dates?.days === 3);
console.log("Total = 3 x $55.00 = $165.00:    ", totalPrice(55, 3) === 165);

console.log("Past pick-up date rejected:      ", !!validateBookingDates({ pickupDate: "2026-11-20", returnDate: "2026-12-02" }, today).errors?.pickupDate);
console.log("Return before pick-up rejected:  ", !!validateBookingDates({ pickupDate: "2026-12-05", returnDate: "2026-12-04" }, today).errors?.returnDate);
console.log("Over 30 days rejected:           ", !!validateBookingDates({ pickupDate: "2026-12-05", returnDate: "2027-01-20" }, today).errors?.returnDate);

const booked = { pickupDate: day("2026-12-05"), returnDate: day("2026-12-08") };
console.log("Overlapping dates clash:         ", overlaps(booked, { pickupDate: day("2026-12-07"), returnDate: day("2026-12-10") }));
console.log("Back-to-back dates don't clash:  ", !overlaps(booked, { pickupDate: day("2026-12-08"), returnDate: day("2026-12-10") }));

const now = new Date("2026-12-01T12:00:00Z");
console.log("Confirmed booking holds the car: ", holdsCar({ status: "Confirmed", codeExpiresAt: null }, now));
console.log("Expired pending doesn't hold it: ", !holdsCar({ status: "Pending", codeExpiresAt: new Date("2026-12-01T11:00:00Z") }, now));