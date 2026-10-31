import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { db } from '@/app/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, email, phoneNumber, password, role } = body;

    // 1. Validate mandatory fields based on your Staff schema
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim();
    const cleanEmail = email ? email.trim().toLowerCase() : null;
    const cleanPhone = phoneNumber ? phoneNumber.trim() : null;
    
    // Fallback to "STAFF" if no specific role is assigned during creation
    const assignRole = role ? role.trim().toUpperCase() : "STAFF"; 

    // 2. Check for pre-existing accounts to prevent Prisma @unique rule crashes
    const existingStaff = await db.staff.findFirst({
      where: {
        OR: [
          { username: cleanUsername },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ...(cleanPhone ? [{ phoneNumber: cleanPhone }] : []),
        ],
      },
    });

    if (existingStaff) {
      if (existingStaff.username === cleanUsername) {
        return NextResponse.json({ error: "Staff username is already taken." }, { status: 409 });
      }
      if (cleanEmail && existingStaff.email === cleanEmail) {
        return NextResponse.json({ error: "Staff email is already registered." }, { status: 409 });
      }
      if (cleanPhone && existingStaff.phoneNumber === cleanPhone) {
        return NextResponse.json({ error: "Staff phone number is already registered." }, { status: 409 });
      }
    }

    // 3. Hash the plain-text password using bcrypt (10 salt rounds)
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Write the new staff member into your database
    const newStaff = await db.staff.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        phoneNumber: cleanPhone,
        passwordHash: passwordHash,
        role: assignRole,
        // twoFactorStatus automatically defaults to "PENDING" per your schema
      },
    });

    // 5. Respond with success metadata (leaving out the passwordHash entirely)
    return NextResponse.json(
      {
        message: "Staff member registered successfully!",
        staff: {
          id: newStaff.id,
          username: newStaff.username,
          email: newStaff.email,
          phoneNumber: newStaff.phoneNumber,
          role: newStaff.role,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Staff Registration API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during staff registration." },
      { status: 500 }
    );
  }
}
