import crypto from "crypto";
import { sendVerificationCode } from "@/app/lib/mailer";

const CODE_TTL_MS = 10 * 60 * 1000;
const CODE_TTL_MINUTES = CODE_TTL_MS / 60_000;
const isDev = process.env.NODE_ENV !== "production";

/** A fresh 6-digit code plus the database fields to store it (resets the attempt counter). */
export function issueCode() {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  return {
    code,
    fields: {
      twoFactorCode: code,
      twoFactorExpiresAt: new Date(Date.now() + CODE_TTL_MS),
      twoFactorAttempts: 0,
    },
  };
}

/** Sends the code. Returns which channels it went to, for the response. */
export async function deliverTwoFactorCode(opts: {
  code: string;
  email?: string | null;
  phone?: string | null;
}) {
  // Handy while developing; never log codes in production.
  if (isDev) {
    console.log(
      `[DEVELOPMENT] 2FA code ${opts.code} -> email: ${opts.email ?? "none"}, sms: ${opts.phone ?? "none"}`
    );
  }

  let emailed = false;
  if (opts.email) {
    try {
      await sendVerificationCode(opts.email, opts.code, CODE_TTL_MINUTES);
      emailed = true;
    } catch (error) {
      if (!isDev) throw error;
      // In development the code is printed above, so sign-in can still be tested.
      console.error("[DEVELOPMENT] Could not email the 2FA code:", error);
    }
  }

  // TODO: SMS (e.g. Twilio Verify). Until then, phone codes only appear in the dev terminal.

  // In development the terminal counts as delivery, so every account can still sign in.
  if (isDev) return { email: !!opts.email, sms: !!opts.phone };

  if (!emailed) {
    throw new Error("2FA code could not be delivered: this account has no email address (SMS is not set up yet).");
  }
  return { email: true, sms: false };
}