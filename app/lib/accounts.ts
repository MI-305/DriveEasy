import { db } from "@/app/lib/db";
import { createSession, type AccountType } from "@/app/lib/session";

export const MAX_CODE_ATTEMPTS = 5;

export type TwoFactorFields = Partial<{
  twoFactorStatus: string;
  twoFactorCode: string | null;
  twoFactorExpiresAt: Date | null;
  twoFactorAttempts: number;
  twoFactorEmail: string | null;
  twoFactorPhone: string | null;
}>;

// Applied when a code is successfully used, so it can never be replayed.
const CODE_CONSUMED = {
  twoFactorCode: null,
  twoFactorExpiresAt: null,
  twoFactorAttempts: 0,
  twoFactorStatus: "ACTIVE",
};

/**
 * The only places where customers and staff differ. `key` is the customer's
 * username or the staff member's id.
 */
export const accounts = {
  customer: {
    find: (key: string) => db.customer.findUnique({ where: { username: key } }),
    update: (key: string, data: TwoFactorFields) =>
      db.customer.update({ where: { username: key }, data }),
    // updateMany + matching on the code makes "use once" atomic: of two
    // simultaneous requests with the same code, only one gets count === 1.
    consumeCode: (key: string, code: string) =>
      db.customer.updateMany({
        where: { username: key, twoFactorCode: code, twoFactorExpiresAt: { gt: new Date() } },
        data: CODE_CONSUMED,
      }),
    incrementAttempts: async (key: string) =>
      (
        await db.customer.update({
          where: { username: key },
          data: { twoFactorAttempts: { increment: 1 } },
          select: { twoFactorAttempts: true },
        })
      ).twoFactorAttempts,
  },
  staff: {
    find: (key: string) => db.staff.findUnique({ where: { id: key } }),
    update: (key: string, data: TwoFactorFields) => db.staff.update({ where: { id: key }, data }),
    consumeCode: (key: string, code: string) =>
      db.staff.updateMany({
        where: { id: key, twoFactorCode: code, twoFactorExpiresAt: { gt: new Date() } },
        data: CODE_CONSUMED,
      }),
    incrementAttempts: async (key: string) =>
      (
        await db.staff.update({
          where: { id: key },
          data: { twoFactorAttempts: { increment: 1 } },
          select: { twoFactorAttempts: true },
        })
      ).twoFactorAttempts,
  },
};

/** Counts a wrong code; after too many, the code is thrown away. Returns true if locked out. */
export async function recordFailedAttempt(accountType: AccountType, key: string) {
  const account = accounts[accountType];
  const attempts = await account.incrementAttempts(key);
  if (attempts < MAX_CODE_ATTEMPTS) return false;

  await account.update(key, { twoFactorCode: null, twoFactorExpiresAt: null, twoFactorAttempts: 0 });
  return true;
}

/** Builds the session for a customer or staff record. */
export function sessionFor(
  accountType: AccountType,
  user: { username: string; email: string | null; id?: string; role?: string }
) {
  return createSession(accountType, {
    id: user.id ?? user.username,
    username: user.username,
    email: user.email,
    ...(accountType === "staff" ? { role: user.role || "STAFF" } : {}),
  });
}
