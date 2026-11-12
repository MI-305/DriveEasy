import { NextResponse } from "next/server";
import { db } from "@/app/lib/db";
import { accounts, sessionFor } from "@/app/lib/accounts";
import { contactFilter, parseContact } from "@/app/lib/contact";
import { fail } from "@/app/lib/http";
import { checkPassword } from "@/app/lib/password";
import { attachPending, attachSession } from "@/app/lib/session";
import { deliverTwoFactorCode, issueCode } from "@/app/lib/twoFactor";

export async function POST(request: Request) {
  try {
    const { identifier, password } = (await request.json().catch(() => null)) ?? {};
    if (typeof identifier !== "string" || typeof password !== "string" || !identifier.trim() || !password) {
      return fail("Credentials are required.", 400);
    }

    // Staff can sign in with username, email or phone number.
    const username = identifier.trim();
    const contact = parseContact(username);
    const staff = await db.staff.findFirst({
      where: { OR: [{ username }, ...(contact ? [contactFilter(contact)] : [])] },
    });

    const passwordOk = await checkPassword(staff?.passwordHash, password);
    if (!staff || !passwordOk) return fail("Invalid staff credentials.", 401);

    if (staff.twoFactorStatus === "ACTIVE") {
      const { code, fields } = issueCode();
      await accounts.staff.update(staff.id, fields);

      const deliveryMethods = await deliverTwoFactorCode({
        code,
        email: staff.twoFactorEmail || staff.email,
        phone: staff.twoFactorPhone || staff.phoneNumber,
      });

      const response = NextResponse.json({
        message: "2FA verification required.",
        requires2FA: true,
        userId: staff.id,
        accountType: "staff",
        deliveryMethods,
      });
      return attachPending(response, "staff", staff.id, "login");
    }

    const response = NextResponse.json({
      message: "Staff login successful",
      requires2FA: false,
      staff: { id: staff.id, username: staff.username, role: staff.role },
    });
    return attachSession(response, sessionFor("staff", staff));
  } catch (error) {
    console.error("Staff Login Error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
