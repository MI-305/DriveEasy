import { NextResponse, type NextRequest } from "next/server";
import { accounts, sessionFor } from "@/app/lib/accounts";
import { readChannel } from "@/app/lib/contact";
import { fail } from "@/app/lib/http";
import {
  attachPending,
  attachSession,
  clearPending,
  readPending,
  readSession,
  type AccountType,
} from "@/app/lib/session";
import { deliverTwoFactorCode, issueCode } from "@/app/lib/twoFactor";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const { action } = body;
    if (action !== "skip" && action !== "initialize") return fail("Invalid action type.", 400);

    // Who is asking comes from signed cookies, never from the request body:
    // either someone who just registered, or someone already signed in.
    const pending = readPending(request);
    const session = readSession(request);

    let actor: { accountType: AccountType; key: string } | null = null;
    let enrolling = false;
    if (pending?.purpose === "enroll") {
      actor = { accountType: pending.accountType, key: pending.key };
      enrolling = true;
    } else if (session) {
      actor = { accountType: session.accountType, key: session.id };
    }
    if (!actor) return fail("Please log in again to manage two-factor authentication.", 401);

    const { accountType, key } = actor;
    const account = accounts[accountType];
    const user = await account.find(key);
    if (!user) return fail("Target user account not found.", 404);

    // Turning 2FA off, or re-enrolling during sign-up, is not allowed once it's active.
    if (user.twoFactorStatus === "ACTIVE" && (enrolling || action === "skip")) {
      return fail("Two-factor authentication is already enabled.", 409);
    }

    // ---- Skip ----
    if (action === "skip") {
      await account.update(key, { twoFactorStatus: "SKIPPED" });
      const response = NextResponse.json({
        message: "2FA enrollment skipped successfully.",
        status: "SKIPPED",
      });

      if (!enrolling) return response;
      // Skipping completes sign-up, so sign the new account in.
      attachSession(response, sessionFor(accountType, user));
      return clearPending(response);
    }

    // ---- Initialize: save contact details and send a code ----
    const email = readChannel(body.email, "email");
    if (!email.ok) return fail(email.error, 400);
    const phone = readChannel(body.phoneNumber, "phone");
    if (!phone.ok) return fail(phone.error, 400);

    // Typed values win (even when cleared); otherwise use what's saved, then the sign-up details.
    const finalEmail = email.value !== undefined ? email.value : user.twoFactorEmail || user.email;
    const finalPhone = phone.value !== undefined ? phone.value : user.twoFactorPhone || user.phoneNumber;
    if (!finalEmail && !finalPhone) {
      return fail("At least one communication route is required.", 400);
    }

    const { code, fields } = issueCode();
    await account.update(key, {
      ...fields,
      ...(email.value !== undefined ? { twoFactorEmail: email.value } : {}),
      ...(phone.value !== undefined ? { twoFactorPhone: phone.value } : {}),
    });

    await deliverTwoFactorCode({ code, email: finalEmail, phone: finalPhone });

    const response = NextResponse.json({
      message: "2FA code generated successfully.",
      status: "PENDING",
      deliveryTargets: { email: finalEmail, phone: finalPhone },
    });
    // Lets the next step (/api/auth-2fa/verify) know who is verifying.
    return attachPending(response, accountType, key, "enroll");
  } catch (error) {
    console.error("2FA Setup Error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
