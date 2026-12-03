export type AccountType = "customer" | "staff";

export const DASHBOARD: Record<AccountType, string> = {
  customer: "/customer/dashboard",
  staff: "/staff/dashboard",
};

/** How long someone waits between "Send a new code" requests (the server enforces it too). */
export const RESEND_WAIT_SECONDS = 60;

export function parseAccountType(value: string | null): AccountType {
  return value === "staff" ? "staff" : "customer";
}

/** Builds /2FA, /2FA/setup or /2FA/verification URLs with consistent query params. */
export function twoFactorUrl(
  path: "/2FA" | "/2FA/setup" | "/2FA/verification",
  identifier: string,
  accountType: AccountType
) {
  const params = new URLSearchParams({ accountType });
  params.set(accountType === "staff" ? "userId" : "username", identifier);
  return `${path}?${params.toString()}`;
}

/** Identity fields the /api/auth-2fa/setup route expects. */
export function twoFactorIdentity(identifier: string, accountType: AccountType) {
  return {
    userId: identifier,
    username: accountType === "customer" ? identifier : undefined,
    accountType,
  };
}
