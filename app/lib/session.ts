import crypto from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { NextRequest, NextResponse } from "next/server";

export type AccountType = "customer" | "staff";
export type PendingPurpose = "enroll" | "login";

export type SessionPayload = {
  id: string;
  username: string;
  email: string | null;
  type: `${AccountType}_account`;
  role?: string;
  expiresAt: number;
};

/**
 * Proof that someone passed the first step (password for "login", sign-up or an
 * existing session for "enroll"), so the 2FA routes know whose account this is.
 */
export type PendingPayload = {
  type: "pending_2fa";
  accountType: AccountType;
  key: string; // customer username or staff id
  purpose: PendingPurpose;
  expiresAt: number;
};

const SESSION_HOURS: Record<AccountType, number> = { staff: 12, customer: 24 * 7 };
const PENDING_MINUTES: Record<PendingPurpose, number> = { enroll: 30, login: 10 };
const PENDING_COOKIE = "pending_2fa";

// No fallback on purpose: a hardcoded secret in source lets anyone forge a session.
function getSecret() {
  const secret = process.env.ENCRYPTION_SECRET;
  if (!secret) throw new Error("ENCRYPTION_SECRET is not set.");
  return secret;
}

function sign(data: string) {
  return crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
}

/** Constant-time string comparison (hashes first so lengths always match). */
export function safeEqual(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function encode(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode<T extends { expiresAt: number }>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;

  if (!safeEqual(signature, sign(body))) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as T;
    return payload.expiresAt > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  maxAge,
  path: "/",
});

// ---- Sessions -------------------------------------------------------------

export function createSession(
  accountType: AccountType,
  claims: Pick<SessionPayload, "id" | "username" | "email" | "role">
) {
  const hours = SESSION_HOURS[accountType];
  const payload: SessionPayload = {
    ...claims,
    type: `${accountType}_account`,
    expiresAt: Date.now() + hours * 60 * 60 * 1000,
  };

  return {
    token: encode(payload),
    cookieName: `${accountType}_session`,
    maxAgeSeconds: hours * 60 * 60,
  };
}

/** Returns the payload if the signature is valid and the session hasn't expired. */
export function verifySession(token: string): SessionPayload | null {
  const payload = decode<SessionPayload>(token);
  const isSession = payload?.type === "customer_account" || payload?.type === "staff_account";
  return isSession ? payload : null;
}

/** The signed-in account for this request, if any. */
export function readSession(request: NextRequest) {
  for (const accountType of ["customer", "staff"] as const) {
    const token = request.cookies.get(`${accountType}_session`)?.value;
    const payload = token ? verifySession(token) : null;
    if (payload?.type === `${accountType}_account`) return { ...payload, accountType };
  }
  return null;
}

/**
 * For server components and server actions: the signed-in account of this type, or null.
 * The expiry check uses the current time, so `connection()` tells Next.js 16 this runs per request.
 */
export async function readSessionCookie(accountType: AccountType) {
  await connection();
  const token = (await cookies()).get(`${accountType}_session`)?.value;
  const payload = token ? verifySession(token) : null;
  return payload?.type === `${accountType}_account` ? payload : null;
}

export function attachSession<T extends NextResponse>(
  response: T,
  session: ReturnType<typeof createSession>
) {
  response.cookies.set({
    name: session.cookieName,
    value: session.token,
    ...cookieOptions(session.maxAgeSeconds),
  });
  return response;
}

// ---- Pending 2FA ----------------------------------------------------------

export function attachPending<T extends NextResponse>(
  response: T,
  accountType: AccountType,
  key: string,
  purpose: PendingPurpose
) {
  const minutes = PENDING_MINUTES[purpose];
  const payload: PendingPayload = {
    type: "pending_2fa",
    accountType,
    key,
    purpose,
    expiresAt: Date.now() + minutes * 60 * 1000,
  };

  response.cookies.set({ name: PENDING_COOKIE, value: encode(payload), ...cookieOptions(minutes * 60) });
  return response;
}

export function readPending(request: NextRequest): PendingPayload | null {
  const token = request.cookies.get(PENDING_COOKIE)?.value;
  const payload = token ? decode<PendingPayload>(token) : null;
  return payload?.type === "pending_2fa" ? payload : null;
}

export function clearPending<T extends NextResponse>(response: T) {
  response.cookies.delete(PENDING_COOKIE);
  return response;
}