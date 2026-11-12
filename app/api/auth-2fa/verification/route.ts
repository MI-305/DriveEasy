import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/app/lib/db';

const SECRET_KEY = process.env.ENCRYPTION_SECRET || 'a_permanent_secure_64_character_secret_key_here';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, username, accountType, code } = body;

    const trackingIdentifier = accountType === 'customer' ? (username || userId) : userId;

    // 1. Validate inputs
    if (!trackingIdentifier || !accountType || !code) {
      return NextResponse.json(
        { error: "Missing required fields: userId, accountType, and code are required." },
        { status: 400 }
      );
    }

    if (accountType !== 'customer' && accountType !== 'staff') {
      return NextResponse.json({ error: "Invalid account type configuration." }, { status: 400 });
    }

    // 2. Fetch the user profile from the database
    let user;
    if (accountType === 'customer') {
      user = await db.customer.findUnique({ where: { username: trackingIdentifier } });
    } else {
      user = await db.staff.findUnique({ where: { id: trackingIdentifier } });
    }

    if (!user) {
      return NextResponse.json({ error: "User account records not found." }, { status: 404 });
    }

    // 3. Security Checks: Validate the code matching and timestamps
    if (!user.twoFactorCode || user.twoFactorCode !== code.trim()) {
      return NextResponse.json({ error: "Invalid verification code." }, { status: 401 });
    }

    if (!user.twoFactorExpiresAt || new Date() > new Date(user.twoFactorExpiresAt)) {
      return NextResponse.json({ error: "Verification code has expired. Request a new one." }, { status: 410 });
    }

    // 4. Clean up security records on successful check so codes cannot be reused (Replay attack protection)
    const secureResetFields = {
      twoFactorCode: null,
      twoFactorExpiresAt: null,
      twoFactorStatus: 'ACTIVE', // If they were verifying from the setup screen, this activates their 2FA permanently!
    };

    if (accountType === 'customer') {
      await db.customer.update({ where: { username: trackingIdentifier }, data: secureResetFields });
    } else {
      await db.staff.update({ where: { id: trackingIdentifier }, data: secureResetFields });
    }

    // 5. Build final secure login token session payload
    const sessionPayload: any = {
      id: accountType === 'customer' ? user.username : (user as any).id,
      username: user.username,
      email: user.email,
      type: accountType === 'customer' ? 'customer_account' : 'staff_account',
    };

    // Apply custom role flag strictly to staff instances
    if (accountType === 'staff') {
      sessionPayload.role = (user as any).role || 'STAFF';
    }

    // Determine authorization window variables
    const isStaff = accountType === 'staff';
    const expirationHours = isStaff ? 12 : 24 * 7; // 12 hours for staff, 7 days for customers
    sessionPayload.expiresAt = Date.now() + 1000 * 60 * 60 * expirationHours;

    const base64Payload = Buffer.from(JSON.stringify(sessionPayload)).toString('base64url');
    const signature = crypto.createHmac('sha256', SECRET_KEY).update(base64Payload).digest('base64url');
    const finalSecureSessionToken = `${base64Payload}.${signature}`;

    // 6. Return response and plant final authentication cookie
    const response = NextResponse.json({
      message: "Two-factor authentication successful. Access granted.",
      user: { id: accountType === 'customer' ? user.username : (user as any).id, username: user.username, accountType }
    }, { status: 200 });


    response.cookies.set({
      name: isStaff ? "staff_session" : "customer_session",
      value: finalSecureSessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * expirationHours,
      path: "/",
    });

    return response;

  } catch (error) {
    console.error("2FA Verification Route Error:", error);
    return NextResponse.json({ error: "An unexpected verification processing failure occurred." }, { status: 500 });
  }
}
