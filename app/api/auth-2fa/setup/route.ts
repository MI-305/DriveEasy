import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/app/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, accountType, action, email, phoneNumber } = body; 

    if (!userId || !accountType || !action) {
      return NextResponse.json({ error: "Missing required tracking parameters." }, { status: 400 });
    }

    // Handle 2FA Opt-out/Skip Request
    if (action === 'skip') {
      const updateData = { twoFactorStatus: 'SKIPPED' };
      if (accountType === 'customer') {
        await db.customer.update({ where: { id: userId }, data: updateData });
      } else {
        await db.staff.update({ where: { id: userId }, data: updateData });
      }
      return NextResponse.json({ message: "2FA enrollment skipped successfully.", status: 'SKIPPED' });
    }

    // Handle 2FA Verification Dispatch Request
    if (action === 'initialize') {
      let userProfile;
      if (accountType === 'customer') {
        userProfile = await db.customer.findUnique({ where: { id: userId } });
      } else {
        userProfile = await db.staff.findUnique({ where: { id: userId } });
      }

      if (!userProfile) {
        return NextResponse.json({ error: "Target user account not found." }, { status: 404 });
      }

      // Logic parsing order: 
      // 1. Text payload data if explicitly typed on form
      // 2. Existing permanent secondary fields if configured previously
      // 3. Original baseline registration inputs as a safety net
      const finalEmail = email !== undefined ? (email ? email.trim().toLowerCase() : null) : (userProfile.twoFactorEmail || userProfile.email);
      const finalPhone = phoneNumber !== undefined ? (phoneNumber ? phoneNumber.trim() : null) : (userProfile.twoFactorPhone || userProfile.phoneNumber);

      if (!finalEmail && !finalPhone) {
        return NextResponse.json({ error: "At least one communication route is required." }, { status: 400 });
      }

      const pinCode = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 10); // 10 minutes

      const updatePayload = {
        twoFactorCode: pinCode,
        twoFactorExpiresAt: expiresAt,
        twoFactorEmail: email !== undefined ? (email ? email.trim().toLowerCase() : null) : userProfile.twoFactorEmail,
        twoFactorPhone: phoneNumber !== undefined ? (phoneNumber ? phoneNumber.trim() : null) : userProfile.twoFactorPhone
      };

      if (accountType === 'customer') {
        await db.customer.update({ where: { id: userId }, data: updatePayload });
      } else {
        await db.staff.update({ where: { id: userId }, data: updatePayload });
      }

      const channelsSent: string[] = [];
      if (finalEmail) channelsSent.push(`Email (${finalEmail})`);
      if (finalPhone) channelsSent.push(`SMS (${finalPhone})`);

      console.log(`[DEVELOPMENT] Setup Code: ${pinCode} | Sent to channels: ${channelsSent.join(' & ')}`);

      return NextResponse.json({
        message: "2FA code generated successfully.",
        status: 'PENDING',
        deliveryTargets: { email: finalEmail, phone: finalPhone }
      }, { status: 200 });
    }

    return NextResponse.json({ error: "Invalid action type." }, { status: 400 });

  } catch (error) {
    console.error("2FA Setup Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
