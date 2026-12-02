// Emails customers about returns:
//   - "Due back tomorrow" reminder, one day before the return date (also sent on the
//     return day itself if it was missed, e.g. the computer was off yesterday)
//   - "Your rental is late" notice, once, after the return date has passed
// Each email goes out at most once per booking (reminderSentAt / lateNoticeSentAt).
// Runs on its own: `npm run dev` doesn't need to be running. Your computer does need to be on.
//
// Try it first (prints what it WOULD send, sends nothing, changes nothing):
//   node --env-file=.env scripts/send-return-reminders.mjs --dry-run
// For real:
//   node --env-file=.env scripts/send-return-reminders.mjs
import { PrismaClient } from "@prisma/client";
import nodemailer from "nodemailer";

const db = new PrismaClient();
const DRY_RUN = process.argv.includes("--dry-run");
const TZ = "America/Toronto";
const SITE = process.env.APP_URL ?? "http://localhost:3000"; // links in the emails

// ---- Dates (Toronto time; @db.Date columns are stored as midnight UTC) ----
const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
const day = (offset) => {
  const d = new Date(`${todayStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};
const today = day(0);
const tomorrow = day(1);
const longDate = (date) =>
  date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const daysLate = (returnDate) => Math.round((today - returnDate) / 86_400_000);

// ---- Email ----
let transporter = null;
function mailer() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env");
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transporter;
}

const escapeHtml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function send(to, subject, lines) {
  const text = lines.join("\n\n");
  const html = `<div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; line-height: 1.5;">${lines
    .map((line) => `<p>${escapeHtml(line).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`)
    .join("")}</div>`;
  await mailer().sendMail({ from: `"DriveEasy" <${process.env.GMAIL_USER}>`, to, subject, text, html });
}

const include = {
  car: { select: { year: true, make: true, model: true } },
  customer: { select: { username: true, email: true, twoFactorEmail: true } },
};
const emailOf = (b) => b.customer.email ?? b.customer.twoFactorEmail ?? null;
const carName = (b) => `${b.car.year} ${b.car.make} ${b.car.model}`;
const reference = (b) => `#${b.id.slice(0, 8).toUpperCase()}`;

const counts = { reminders: 0, late: 0, skipped: 0, failed: 0 };

async function handle(kind, booking, subject, lines, markSent) {
  const to = emailOf(booking);
  const label = `${kind.padEnd(8)} ${carName(booking)} · ${booking.customer.username} · ${to ?? "NO EMAIL"}`;
  if (!to) {
    console.log(`  SKIP  ${label}`);
    counts.skipped++;
    return;
  }
  if (DRY_RUN) {
    console.log(`  WOULD SEND  ${label}\n        "${subject}"`);
    counts[kind === "reminder" ? "reminders" : "late"]++;
    return;
  }
  try {
    await send(to, subject, lines);
    await markSent(); // only after the email actually went out
    console.log(`  SENT  ${label}`);
    counts[kind === "reminder" ? "reminders" : "late"]++;
  } catch (error) {
    console.error(`  FAILED  ${label}: ${error.message}`);
    counts.failed++;
  }
}

try {
  console.log(`${DRY_RUN ? "[DRY RUN] " : ""}Return reminders for ${todayStr} (Toronto)\n`);

  // 1. Due back tomorrow (or today, if yesterday's reminder was missed)
  const dueSoon = await db.booking.findMany({
    where: {
      status: "Confirmed",
      returnedAt: null,
      reminderSentAt: null,
      returnDate: { gte: today, lte: tomorrow },
    },
    include,
  });
  for (const b of dueSoon) {
    const when = b.returnDate.getTime() === tomorrow.getTime() ? "tomorrow" : "today";
    await handle(
      "reminder",
      b,
      `Reminder: your DriveEasy rental is due back ${when}`,
      [
        `Hi ${b.customer.username},`,
        `Your ${carName(b)} is due back ${when}, ${longDate(b.returnDate)}, at ${b.dropoffLocation}.`,
        `Booking ${reference(b)}: ${SITE}/customer/bookings/${b.id}`,
        `Thanks for driving with DriveEasy.`,
      ],
      () => db.booking.update({ where: { id: b.id }, data: { reminderSentAt: new Date() } })
    );
  }

  // 2. Late: return date has passed and the car isn't back
  const late = await db.booking.findMany({
    where: {
      status: "Confirmed",
      returnedAt: null,
      lateNoticeSentAt: null,
      returnDate: { lt: today },
    },
    include,
  });
  for (const b of late) {
    const days = daysLate(b.returnDate);
    await handle(
      "late",
      b,
      `Your DriveEasy rental is overdue`,
      [
        `Hi ${b.customer.username},`,
        `Your ${carName(b)} was due back on ${longDate(b.returnDate)} (${days} day${days === 1 ? "" : "s"} ago) and hasn't been returned yet.`,
        `Please return it to ${b.dropoffLocation} as soon as you can, or contact us if you need help.`,
        `Booking ${reference(b)}: ${SITE}/customer/bookings/${b.id}`,
      ],
      () => db.booking.update({ where: { id: b.id }, data: { lateNoticeSentAt: new Date() } })
    );
  }

  if (dueSoon.length + late.length === 0) console.log("  Nothing to send today.");
  console.log(
    `\n${DRY_RUN ? "Would send" : "Sent"}: ${counts.reminders} reminder(s), ${counts.late} late notice(s).` +
      (counts.skipped ? ` Skipped ${counts.skipped} (no email address).` : "") +
      (counts.failed ? ` FAILED ${counts.failed}; they'll be retried next run.` : "")
  );
  process.exitCode = counts.failed > 0 ? 1 : 0;
} finally {
  await db.$disconnect();
}
