import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { db } from '@/app/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, email, phoneNumber, password } = body;

    // 1. Validate required fields (username and password are required based on your schema)
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    // Ensure they provided at least an email OR a phone number
    if (!email && !phoneNumber) {
      return NextResponse.json(
        { error: "Please provide either an email address or a phone number." },
        { status: 400 }
      );
    }

    const cleanUsername = username.trim();
    const cleanEmail = email ? email.trim().toLowerCase() : null;
    const cleanPhone = phoneNumber ? phoneNumber.trim() : null;

    // 2. Check if username, email, or phone already exists to prevent duplicate errors
    const existingCustomer = await db.customer.findFirst({
      where: {
        OR: [
          { username: cleanUsername },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
          ...(cleanPhone ? [{ phoneNumber: cleanPhone }] : []),
        ],
      },
    });

    if (existingCustomer) {
      if (existingCustomer.username === cleanUsername) {
        return NextResponse.json({ error: "Username is already taken." }, { status: 409 });
      }
      if (cleanEmail && existingCustomer.email === cleanEmail) {
        return NextResponse.json({ error: "Email is already registered." }, { status: 409 });
      }
      if (cleanPhone && existingCustomer.phoneNumber === cleanPhone) {
        return NextResponse.json({ error: "Phone number is already registered." }, { status: 409 });
      }
    }

    // 3. Hash the plain-text password using bcrypt before saving
    // 10 rounds balances strong security with server speed
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Create the new customer in your database
    const newCustomer = await db.customer.create({
      data: {
        username: cleanUsername,
        email: cleanEmail,
        phoneNumber: cleanPhone,
        passwordHash: passwordHash,
        // twoFactorStatus defaults to "PENDING" automatically via your schema setup
      },
    });

    // 5. Return success response (never expose the passwordHash in the response)
    return NextResponse.json(
      {
        message: "Customer registered successfully!",
        customer: {
          id: newCustomer.id,
          username: newCustomer.username,
          email: newCustomer.email,
          phoneNumber: newCustomer.phoneNumber,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Registration API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during registration." },
      { status: 500 }
    );
  }
}
