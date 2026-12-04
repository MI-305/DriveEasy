import { NextResponse } from "next/server";
import { db } from "@/app/lib/db";
import { readContact } from "@/app/lib/contact";
import { fail } from "@/app/lib/http";
import { hashPassword, validatePassword } from "@/app/lib/password";
import { conflictFilter, conflictMessage, isUniqueViolation, validateStaffId } from "@/app/lib/registration";
import { attachPending } from "@/app/lib/session";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) return fail("Username and password are required.", 400);

    const idError = validateStaffId(id);
    if (idError) return fail(idError, 400);

    const passwordError = validatePassword(password);
    if (passwordError) return fail(passwordError, 400);

    // Email is required; readContact rejects a missing or invalid address.
    const contact = readContact(body);
    if (!contact.ok) return fail(contact.error, 400);

    // The typed Staff ID becomes the account's id (instead of a random one).
    const wanted = { id, username, email: contact.email };

    const existing = await db.staff.findFirst({ where: { OR: conflictFilter(wanted) } });
    if (existing) return fail(conflictMessage(existing, wanted, true), 409);

    // The role is never taken from the request: anyone could otherwise register as ADMIN.
    // Promote accounts through a seed script or an admin-only endpoint instead.
    const staff = await db.staff.create({
      data: { ...wanted, passwordHash: await hashPassword(password), role: "STAFF" },
    });

    const response = NextResponse.json(
      {
        message: "Staff member registered successfully!",
        staff: {
          id: staff.id,
          username: staff.username,
          email: staff.email,
          role: staff.role,
        },
      },
      { status: 201 }
    );
    // Lets the 2FA setup/skip steps know who just registered.
    return attachPending(response, "staff", staff.id, "enroll");
  } catch (error) {
    if (isUniqueViolation(error)) return fail("An account with these details already exists.", 409);
    console.error("Staff Registration API Error:", error);
    return fail("An unexpected error occurred during staff registration.", 500);
  }
}
