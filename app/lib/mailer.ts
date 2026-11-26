// Sends emails from the Gmail account in .env (GMAIL_USER + GMAIL_APP_PASSWORD).
// Server-only: never import this file from a "use client" component.

import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env");
  }
  // Created once and reused for every email.
  transporter ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  return transporter;
}

/**
 * Emails a 2FA code to `to` (any email address: Gmail, Outlook, Yahoo, school...).
 * Throws if the email could not be sent, so the caller can show an error.
 */
export async function sendVerificationCode(to: string, code: string, minutesValid = 10) {
  // Handy while developing; never log codes in production.
  if (process.env.NODE_ENV !== "production") {
    console.log(`[2FA] Code for ${to}: ${code}`);
  }

  await getTransporter().sendMail({
    from: `"DriveEasy" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Your DriveEasy verification code: ${code}`,
    text:
      `Your DriveEasy verification code is ${code}.\n\n` +
      `It expires in ${minutesValid} minutes. If you didn't try to sign in, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2 style="margin: 0 0 16px;">DriveEasy verification code</h2>
        <p>Enter this code to finish signing in:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 16px 0;">${code}</p>
        <p style="color: #555;">It expires in ${minutesValid} minutes.</p>
        <p style="color: #888; font-size: 13px;">If you didn't try to sign in, you can ignore this email.</p>
      </div>
    `,
  });
}

/** UA-2.3: Emails the code that confirms a booking. Throws if the email could not be sent. */
export async function sendBookingCode(to: string, code: string, summary: string, minutesValid = 10) {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[Booking] Code for ${to}: ${code}`);
  }

  await getTransporter().sendMail({
    from: `"DriveEasy" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Confirm your DriveEasy booking: ${code}`,
    text:
      `Your DriveEasy booking code is ${code}.\n\n${summary}\n\n` +
      `Enter the code within ${minutesValid} minutes to confirm the booking. If you didn't book a car, you can ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px;">
        <h2 style="margin: 0 0 16px;">Confirm your DriveEasy booking</h2>
        <p>${summary}</p>
        <p>Enter this code to confirm it:</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 16px 0;">${code}</p>
        <p style="color: #555;">It expires in ${minutesValid} minutes.</p>
        <p style="color: #888; font-size: 13px;">If you didn't book a car, you can ignore this email.</p>
      </div>
    `,
  });
}
