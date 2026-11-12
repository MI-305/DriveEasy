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

    // Customers sign in with the email or phone number they registered with.
    const contact = parseContact(identifier);
    const customer = contact
      ? await db.customer.findFirst({ where: contactFilter(contact) })
      : null;

    const passwordOk = await checkPassword(customer?.passwordHash, password);
    if (!customer || !passwordOk) return fail("Invalid credentials.", 401);

    // 2FA enrolled: send a code and let the client continue to /2FA/verification.
    if (customer.twoFactorStatus === "ACTIVE") {
      const { code, fields } = issueCode();
      await accounts.customer.update(customer.username, fields);

      const deliveryMethods = await deliverTwoFactorCode({
        code,
        email: customer.twoFactorEmail || customer.email,
        phone: customer.twoFactorPhone || customer.phoneNumber,
      });

      const response = NextResponse.json({
        message: "2FA verification required.",
        requires2FA: true,
        userId: customer.username,
        username: customer.username,
        accountType: "customer",
        deliveryMethods,
      });
      return attachPending(response, "customer", customer.username, "login");
    }

    // 2FA skipped or still pending: normal login.
    const response = NextResponse.json({
      message: "Login successful",
      requires2FA: false,
      customer: { id: customer.username, username: customer.username },
    });
    return attachSession(response, sessionFor("customer", customer));
  } catch (error) {
    console.error("Customer Login Error:", error);
    return fail("An unexpected error occurred.", 500);
  }
}
