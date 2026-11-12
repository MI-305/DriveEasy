import crypto from "crypto";

const CODE_TTL_MS = 10 * 60 * 1000;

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
  if (process.env.NODE_ENV === "production") {
    // TODO: plug in your email / SMS provider. Never log the code in production.
    throw new Error("2FA delivery provider is not configured.");
  }

  console.log(
    `[DEVELOPMENT] 2FA code ${opts.code} -> email: ${opts.email ?? "none"}, sms: ${opts.phone ?? "none"}`
  );
  return { email: !!opts.email, sms: !!opts.phone };
}
