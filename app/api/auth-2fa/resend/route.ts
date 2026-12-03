import { NextResponse, type NextRequest } from "next/server";
import { accounts } from "@/app/lib/accounts";
import { RESEND_WAIT_SECONDS } from "@/app/lib/auth";
import { fail } from "@/app/lib/http";
import { attachPending, readPending } from "@/app/lib/session";
import { deliverTwoFactorCode, issueCode, maskEmail, secondsUntilResend } from "@/app/lib/twoFactor";

/** "Send a new code" on the verification page, for both sign-in and 2FA setup. */
export async function POST(request: NextRequest) {
  try {
    // Only someone who passed the password step (or is setting up 2FA) has this cookie.
    const pending = readPending(request);
    if (!pending) return fail("Your verification session has expired. Please log in again.", 401);

    const { accountType, key, purpose } = pending;
    const account = accounts[accountType];
    const user = await account.find(key);
    if (!user) return fail("Account not found. Please log in again.", 404);

    if (purpose === "login" && user.twoFactorStatus !== "ACTIVE") {
      return fail("Two-factor authentication isn't turned on for this account. Please log in again.", 400);
    }

    const email = user.twoFactorEmail || user.email;
    if (!email) return fail("This account has no email address to send a code to.", 400);

    // One new code per minute, so nobody can flood the inbox.
    const wait = secondsUntilResend(user.twoFactorExpiresAt);
    if (wait > 0) {
      return NextResponse.json(
        { error: `Please wait ${wait} seconds before asking for another code.`, retryAfter: wait },
        { status: 429 }
      );
    }

    // Replaces the old code and resets the wrong-attempt counter.
    const { code, fields } = issueCode();
    await account.update(key, fields);
    await deliverTwoFactorCode({ code, email });

    const response = NextResponse.json({
      message: "A new code has been sent.",
      sentTo: maskEmail(email),
      retryAfter: RESEND_WAIT_SECONDS,
    });
    // Gives the person the full time window again to type the new code.
    return attachPending(response, accountType, key, purpose);
  } catch (error) {
    console.error("2FA Resend Error:", error);
    return fail("Couldn't send a new code. Please try again.", 500);
  }
}
