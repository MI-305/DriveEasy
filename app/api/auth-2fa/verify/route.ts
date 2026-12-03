import { NextResponse, type NextRequest } from "next/server";
import { MAX_CODE_ATTEMPTS, accounts, recordFailedAttempt, sessionFor } from "@/app/lib/accounts";
import { fail } from "@/app/lib/http";
import { attachSession, clearPending, readPending } from "@/app/lib/session";

/** Tells the page to offer "Send a new code" straight away. */
const needsNewCode = (error: string, status: number) =>
  NextResponse.json({ error, needsNewCode: true }, { status });

export async function POST(request: NextRequest) {
  try {
    // Whose code this is comes from the signed pending_2fa cookie (set after the password
    // step or during sign-up), never from the request body.
    const pending = readPending(request);
    if (!pending) return fail("Your verification session has expired. Please log in again.", 401);

    const body = (await request.json().catch(() => null)) ?? {};
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^\d{6}$/.test(code)) return fail("Enter the 6-digit code from your email.", 400);

    const { accountType, key } = pending;
    const account = accounts[accountType];
    const user = await account.find(key);
    if (!user) return fail("Account not found. Please log in again.", 404);

    if (!user.twoFactorCode) {
      return needsNewCode("This code is no longer valid. Send a new code to try again.", 410);
    }
    if (!user.twoFactorExpiresAt || user.twoFactorExpiresAt <= new Date()) {
      return needsNewCode("This code has expired. Send a new code to try again.", 410);
    }

    // Matches and uses the code in one step, so it can never be used twice.
    // Also turns 2FA on (twoFactorStatus = "ACTIVE") when this is the setup step.
    const { count } = await account.consumeCode(key, code);
    if (count === 1) {
      const response = NextResponse.json({
        message: "Two-factor authentication successful.",
        user: { id: key, username: user.username, accountType },
      });
      attachSession(response, sessionFor(accountType, user));
      return clearPending(response);
    }

    // Wrong code: count it. After MAX_CODE_ATTEMPTS the code is thrown away.
    const lockedOut = await recordFailedAttempt(accountType, key);
    if (lockedOut) {
      return needsNewCode("Too many wrong attempts. Send a new code to try again.", 429);
    }
    const left = Math.max(1, MAX_CODE_ATTEMPTS - (user.twoFactorAttempts + 1));
    return fail(`Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} left.`, 401);
  } catch (error) {
    console.error("2FA Verification Route Error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
