import { NextResponse, type NextRequest } from "next/server";
import { accounts, recordFailedAttempt, sessionFor } from "@/app/lib/accounts";
import { fail } from "@/app/lib/http";
import { attachSession, clearPending, readPending, safeEqual } from "@/app/lib/session";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const code = typeof body?.code === "string" ? body.code.trim() : "";
    if (!code) return fail("Missing required field: code.", 400);

    // Who is verifying comes from the signed cookie set after the password (or
    // sign-up) step, never from the request body.
    const pending = readPending(request);
    if (!pending) return fail("Your verification session has expired. Please log in again.", 401);
    const { accountType, key } = pending;

    const account = accounts[accountType];
    const user = await account.find(key);
    if (!user) return fail("User account records not found.", 404);

    if (!user.twoFactorCode || !safeEqual(user.twoFactorCode, code)) {
      if (user.twoFactorCode && (await recordFailedAttempt(accountType, key))) {
        return fail("Too many incorrect attempts. Please request a new code.", 429);
      }
      return fail("Invalid verification code.", 401);
    }
    if (!user.twoFactorExpiresAt || user.twoFactorExpiresAt < new Date()) {
      return fail("Verification code has expired. Request a new one.", 410);
    }

    // Use up the code (replay protection) and switch 2FA on.
    const { count } = await account.consumeCode(key, code);
    if (count !== 1) return fail("Invalid verification code.", 401);

    const id = "id" in user ? user.id : user.username;
    const response = NextResponse.json({
      message: "Two-factor authentication successful. Access granted.",
      user: { id, username: user.username, accountType },
    });

    attachSession(response, sessionFor(accountType, user));
    return clearPending(response);
  } catch (error) {
    console.error("2FA Verification Route Error:", error);
    return fail("An unexpected verification processing failure occurred.", 500);
  }
}
