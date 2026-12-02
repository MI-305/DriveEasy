// UI-2.2: emails the digital receipt to the customer.
// Server-only. Uses the same Gmail account as the other emails (GMAIL_USER + GMAIL_APP_PASSWORD).
import nodemailer, { type Transporter } from "nodemailer";
import type { BookingReceipt } from "@/app/lib/payment-options";

const SITE = process.env.APP_URL ?? "http://localhost:3000"; // link back to the booking

let transporter: Transporter | null = null;

function getMailer(): Transporter {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env");
  transporter ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transporter;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Emails a receipt to the customer's address on the receipt.
 * Never throws: a failed email is logged and returns false, so it can't undo a booking or payment.
 */
export async function emailReceipt(receipt: BookingReceipt, options: { updated?: boolean } = {}): Promise<boolean> {
  const to = receipt.customerEmail.trim();
  if (!to) {
    console.warn(`Receipt not emailed: booking ${receipt.bookingId} has no customer email.`);
    return false;
  }

  const reference = `#${receipt.bookingId.slice(0, 8).toUpperCase()}`;
  const days = `${receipt.rentalDays} day${receipt.rentalDays === 1 ? "" : "s"}`;
  const rows: [string, string][] = [
    ["Booking", reference],
    ["Customer", receipt.customerName],
    ["Vehicle", receipt.carName],
    ["Rental dates", `${receipt.pickupDate} to ${receipt.returnDate} (${days})`],
    ["Payment", `${receipt.paymentLabel} (${receipt.paymentReference})`],
    ["Total", `$${receipt.totalPrice.toFixed(2)}`],
    ["Confirmed", receipt.confirmedAt],
  ];
  const link = `${SITE}/customer/bookings/${receipt.bookingId}`;
  const heading = options.updated ? "Your updated DriveEasy receipt" : "Your DriveEasy receipt";
  const intro = options.updated
    ? "Your payment method has been updated. Here is your new receipt."
    : "Thanks for booking with DriveEasy. Here is your receipt.";

  const text = [
    heading,
    intro,
    ...rows.map(([label, value]) => `${label}: ${value}`),
    `View your booking: ${link}`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; color: #111;">
      <h2 style="margin: 0 0 8px;">${escapeHtml(heading)}</h2>
      <p style="margin: 0 0 16px; color: #444;">${escapeHtml(intro)}</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        ${rows
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding: 8px 0; color: #666; border-bottom: 1px solid #eee; width: 130px;">${escapeHtml(label)}</td>
            <td style="padding: 8px 0; border-bottom: 1px solid #eee; font-weight: ${label === "Total" ? "bold" : "normal"};">${escapeHtml(value)}</td>
          </tr>`
          )
          .join("")}
      </table>
      <p style="margin: 20px 0 0;"><a href="${escapeHtml(link)}">View your booking</a></p>
    </div>`;

  try {
    await getMailer().sendMail({
      from: `"DriveEasy" <${process.env.GMAIL_USER}>`,
      to,
      subject: `${heading}: booking ${reference}`,
      text,
      html,
    });
    return true;
  } catch (error) {
    console.error(`Receipt email for booking ${receipt.bookingId} failed:`, error);
    return false;
  }
}
