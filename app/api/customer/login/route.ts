import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { db } from '@/app/lib/db';

const SECRET_KEY = process.env.ENCRYPTION_SECRET || 'a_permanent_secure_64_character_secret_key_here';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password } = body;

    if (!identifier || !password) {
      return NextResponse.json({ error: "Credentials are required." }, { status: 400 });
    }

    const cleanIdentifier = identifier.trim();

    // Find customer by registration email or phone
    const customer = await db.customer.findFirst({
      where: {
        OR: [
          { email: cleanIdentifier.toLowerCase() },
          { phoneNumber: cleanIdentifier }
        ]
      }
    });

    if (!customer || !(await bcrypt.compare(password, customer.passwordHash))) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    // 🌟 INTERCEPT FLOW IF 2FA IS ENROLLED
    if (customer.twoFactorStatus === 'ACTIVE') {
      const pinCode = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 10); // 10 minutes

      await db.customer.update({
        where: { id: customer.id },
        data: { twoFactorCode: pinCode, twoFactorExpiresAt: expiresAt }
      });

      // Prioritize secondary 2FA contact records, fallback to registration strings
      const targetEmail = customer.twoFactorEmail || customer.email;
      const targetPhone = customer.twoFactorPhone || customer.phoneNumber;

      console.log(`[DEVELOPMENT] Customer 2FA Pin: ${pinCode} sent to Email: ${targetEmail} / SMS: ${targetPhone}`);

      return NextResponse.json({
        message: "2FA verification required.",
        requires2FA: true,
        userId: customer.id,
        accountType: "customer",
        deliveryMethods: { email: !!targetEmail, sms: !!targetPhone }
      }, { status: 200 });
    }

    // 🌟 STANDARD LOGIN (If 2FA is SKIPPED or PENDING)
    const sessionPayload = JSON.stringify({
      id: customer.id,
      email: customer.email,
      username: customer.username,
      type: "customer_account",
      expiresAt: Date.now() + 1000 * 60 * 60 * 24 * 7 // 7 days
    });

    const base64Payload = Buffer.from(sessionPayload).toString('base64url');
    const signature = crypto.createHmac('sha256', SECRET_KEY).update(base64Payload).digest('base64url');
    const secureToken = `${base64Payload}.${signature}`;

    const response = NextResponse.json({
      message: "Login successful",
      requires2FA: false,
      customer: { id: customer.id, username: customer.username }
    }, { status: 200 });

    response.cookies.set({
      name: "customer_session",
      value: secureToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;

  } catch (error) {
    console.error("Customer Login Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}



