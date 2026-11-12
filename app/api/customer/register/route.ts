import { NextResponse } from "next/server";
import { db } from "@/app/lib/db";
import { readContact } from "@/app/lib/contact";
import { fail } from "@/app/lib/http";
import { hashPassword, validatePassword } from "@/app/lib/password";
import { conflictFilter, conflictMessage, isUniqueViolation } from "@/app/lib/registration";
import { attachPending } from "@/app/lib/session";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) return fail("Username and password are required.", 400);

    const passwordError = validatePassword(password);
    if (passwordError) return fail(passwordError, 400);

    const contact = readContact(body);
    if (!contact.ok) return fail(contact.error, 400);

    const { email, phoneNumber } = contact;
    if (!email && !phoneNumber) {
      return fail("Please provide either an email address or a phone number.", 400);
    }

    const wanted = { username, email, phoneNumber };
    const existing = await db.customer.findFirst({ where: { OR: conflictFilter(wanted) } });
    if (existing) return fail(conflictMessage(existing, wanted), 409);

    // twoFactorStatus defaults to "PENDING" via the schema.
    const customer = await db.customer.create({
      data: { ...wanted, passwordHash: await hashPassword(password) },
    });

    const response = NextResponse.json(
      {
        message: "Customer registered successfully!",
        customer: {
          id: customer.username,
          username: customer.username,
          email: customer.email,
          phoneNumber: customer.phoneNumber,
        },
      },
      { status: 201 }
    );
    // Lets the 2FA setup/skip steps know who just registered.
    return attachPending(response, "customer", customer.username, "enroll");
  } catch (error) {
    if (isUniqueViolation(error)) return fail("An account with these details already exists.", 409);
    console.error("Registration API Error:", error);
    return fail("An unexpected error occurred during registration.", 500);
  }
}
