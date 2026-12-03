import crypto from "crypto";
import { RESEND_WAIT_SECONDS } from "@/app/lib/auth";
import { sendVerificationCode } from "@/app/lib/mailer";

export const CODE_TTL_MS = 10 * 60 * 1000;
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

/**
 * Seconds left before another code may be sent. Worked out from the current code's
 * expiry time (expiry minus 10 minutes = when it was sent), so no extra column is needed.
 * 0 when there is no code, e.g. after it was thrown away for too many wrong attempts.
 */
export function secondsUntilResend(expiresAt: Date | null, now = Date.now()): number {
  if (!expiresAt) return 0;
  const sentAt = expiresAt.getTime() - CODE_TTL_MS;
  return Math.max(0, Math.ceil((sentAt + RESEND_WAIT_SECONDS * 1000 - now) / 1000));
}

/** "isholam30@gmail.com" -> "is•••••••@gmail.com", for "code sent to …" messages. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const shown = local.slice(0, Math.min(2, local.length));
  return `${shown}${"•".repeat(Math.max(1, local.length - shown.length))}@${domain}`;
}

/** Emails the code. Returns whether it went out, for the response. */
export async function deliverTwoFactorCode(opts: { code: string; email?: string | null }) {
  // Handy while developing; never log codes in production.
  if (isDev) {
    console.log(`[DEVELOPMENT] 2FA code ${opts.code} -> email: ${opts.email ?? "none"}`);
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

  // In development the terminal counts as delivery, so every account can still sign in.
  if (isDev) return { email: !!opts.email };

  if (!emailed) throw new Error("2FA code could not be delivered: this account has no email address.");
  return { email: true };
}
