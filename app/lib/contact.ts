// Accounts are reached by email only (phone numbers were removed).
export type Contact = { kind: "email"; value: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks a typed value is an email address and normalises it (trimmed, lower-case). */
export function parseContact(raw: string): Contact | null {
  const value = raw.trim().toLowerCase();
  return EMAIL_RE.test(value) ? { kind: "email", value } : null;
}

/** Prisma `where` fragment for looking an account up by its email. */
export const contactFilter = (contact: Contact) => ({ email: contact.value });

type ContactResult = { ok: true; email: string } | { ok: false; error: string };

/**
 * Reads the email a registration request carries. Accepts `identifier`
 * (what the forms send) as well as an explicit `email`. Email is required.
 */
export function readContact(body: Record<string, unknown>): ContactResult {
  for (const raw of [body.email, body.identifier]) {
    if (typeof raw !== "string" || !raw.trim()) continue;

    const contact = parseContact(raw);
    if (!contact) return { ok: false, error: "Enter a valid email address." };
    return { ok: true, email: contact.value };
  }
  return { ok: false, error: "Email address is required." };
}

type EmailFieldResult = { ok: true; value: string | undefined } | { ok: false; error: string };

/**
 * The email field from the 2FA setup form.
 * undefined = not sent or left blank (use what's saved), string = validated address.
 */
export function readEmailField(raw: unknown): EmailFieldResult {
  if (raw === undefined || raw === null || (typeof raw === "string" && !raw.trim())) {
    return { ok: true, value: undefined };
  }
  const contact = typeof raw === "string" ? parseContact(raw) : null;
  if (!contact) return { ok: false, error: "Enter a valid email address." };
  return { ok: true, value: contact.value };
}
