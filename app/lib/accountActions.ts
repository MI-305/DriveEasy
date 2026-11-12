"use server";

import { cookies } from "next/headers";
import type { AccountType } from "@/app/lib/session";

// TODO: change these if your routes are different.
const WELCOME_PATH = "/";
const LOGIN_PATH: Record<AccountType, string> = {
  customer: "/customer/login",
  staff: "/staff/login",
};

function assertAccountType(value: unknown): asserts value is AccountType {
  // Server actions are public endpoints, so never trust the argument.
  if (value !== "customer" && value !== "staff") throw new Error("Invalid account type");
}

/**
 * Deletes the session cookie set by createSession() in session.ts, plus any
 * half-finished 2FA step (the "pending_2fa" cookie from attachPending()).
 */
async function clearSession(accountType: AccountType) {
  const jar = await cookies();
  jar.delete(`${accountType}_session`);
  jar.delete("pending_2fa"); // must match PENDING_COOKIE in session.ts
}

// Both actions return where to go next instead of redirecting. The menu then does a
// full page load, which wipes pages Next.js keeps in memory (e.g. a filled-in 2FA form).

/** Signs out of this portal; the menu then opens the welcome page. */
export async function logOut(accountType: AccountType): Promise<string> {
  assertAccountType(accountType);
  await clearSession(accountType);
  return WELCOME_PATH;
}

/**
 * Clears any saved session for the other portal, so its login page asks for
 * credentials instead of reusing an old account; the menu then opens that login page.
 */
export async function switchPortal(target: AccountType): Promise<string> {
  assertAccountType(target);
  await clearSession(target);
  return LOGIN_PATH[target];
}