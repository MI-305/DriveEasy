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

    // Find staff by registration username, email, or phone
    const staff = await db.staff.findFirst({
      where: {
        OR: [
          { username: cleanIdentifier },
          { email: cleanIdentifier.toLowerCase() },
          { phoneNumber: cleanIdentifier }
        ]
      }
    });

    if (!staff || !(await bcrypt.compare(password, staff.passwordHash))) {
      return NextResponse.json({ error: "Invalid staff credentials." }, { status: 401 });
    }

    // 🌟 INTERCEPT FLOW IF 2FA IS ENROLLED
    if (staff.twoFactorStatus === 'ACTIVE') {
      const pinCode = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 10); // 10 minutes

      await db.staff.update({
        where: { id: staff.id },
        data: { twoFactorCode: pinCode, twoFactorExpiresAt: expiresAt }
      });

      const targetEmail = staff.twoFactorEmail || staff.email;
      const targetPhone = staff.twoFactorPhone || staff.phoneNumber;

      console.log(`[DEVELOPMENT] Staff 2FA Pin: ${pinCode} sent to Email: ${targetEmail} / SMS: ${targetPhone}`);

      return NextResponse.json({
        message: "2FA verification required.",
        requires2FA: true,
        userId: staff.id,
        accountType: "staff",
        deliveryMethods: { email: !!targetEmail, sms: !!targetPhone }
      }, { status: 200 });
    }

    // 🌟 STANDARD LOGIN (If 2FA is SKIPPED or PENDING)
    const sessionPayload = JSON.stringify({
      id: staff.id,
      username: staff.username,
      role: staff.role,
      type: "staff_account",
      expiresAt: Date.now() + 1000 * 60 * 60 * 12 // 12 hours
    });

    const base64Payload = Buffer.from(sessionPayload).toString('base64url');
    const signature = crypto.createHmac('sha256', SECRET_KEY).update(base64Payload).digest('base64url');
    const secureToken = `${base64Payload}.${signature}`;

    const response = NextResponse.json({
      message: "Staff login successful",
      requires2FA: false,
      staff: { id: staff.id, username: staff.username, role: staff.role }
    }, { status: 200 });

    response.cookies.set({
      name: "staff_session",
      value: secureToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 12,
      path: "/",
    });

    return response;

  } catch (error) {
    console.error("Staff Login Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
