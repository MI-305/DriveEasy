import { NextResponse } from 'next/server';
import { db } from '@/app/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, accountType, action } = body;

    // 1. Validate incoming parameters
    if (!userId || !accountType || !action) {
      return NextResponse.json(
        { error: "Missing required fields: userId, accountType, and action are required." },
        { status: 400 }
      );
    }

    if (accountType !== 'customer' && accountType !== 'staff') {
      return NextResponse.json(
        { error: "Invalid accountType. Must be 'customer' or 'staff'." },
        { status: 400 }
      );
    }

    if (action !== 'skip' && action !== 'complete') {
      return NextResponse.json(
        { error: "Invalid action. Must be 'skip' or 'complete'." },
        { status: 400 }
      );
    }

    // Map the user action to the statuses specified in your Prisma schema comments
    const statusValue = action === 'skip' ? 'SKIPPED' : 'ACTIVE';

    // 2. Perform conditional database updates based on accountType
    if (accountType === 'customer') {
      // Verify customer exists first
      const customer = await db.customer.findUnique({ where: { id: userId } });
      if (!customer) {
        return NextResponse.json({ error: "Customer record not found." }, { status: 404 });
      }

      // Update customer status
      await db.customer.update({
        where: { id: userId },
        data: { twoFactorStatus: statusValue },
      });

    } else {
      // Verify staff exists first
      const staff = await db.staff.findUnique({ where: { id: userId } });
      if (!staff) {
        return NextResponse.json({ error: "Staff record not found." }, { status: 404 });
      }

      // Update staff status
      await db.staff.update({
        where: { id: userId },
        data: { twoFactorStatus: statusValue },
      });
    }

    return NextResponse.json(
      { 
        message: `2FA setup updated successfully. Status set to ${statusValue}.`,
        status: statusValue 
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("2FA Setup Route Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while modifying 2FA settings." },
      { status: 500 }
    );
  }
}
