export type Contact = { kind: "email"; value: string } | { kind: "phone"; value: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{7,15}$/;

/** Decides whether a typed value is an email or a phone number, and normalises it. */
export function parseContact(raw: string): Contact | null {
  const value = raw.trim();
  if (EMAIL_RE.test(value)) return { kind: "email", value: value.toLowerCase() };

  const phone = value.replace(/[\s().-]/g, "");
  if (PHONE_RE.test(phone)) return { kind: "phone", value: phone };

  return null;
}

/** Prisma `where` fragment for looking an account up by a parsed contact. */
export const contactFilter = (contact: Contact) =>
  contact.kind === "email" ? { email: contact.value } : { phoneNumber: contact.value };

type ContactResult =
  | { ok: true; email: string | null; phoneNumber: string | null }
  | { ok: false; error: string };

/**
 * Reads the email/phone a registration request carries. Accepts `identifier`
 * (what the forms send) as well as explicit `email` / `phoneNumber`, and sorts
 * each value by what it actually is, so a phone number can't end up in `email`.
 */
export function readContact(body: Record<string, unknown>): ContactResult {
  let email: string | null = null;
  let phoneNumber: string | null = null;

  for (const raw of [body.email, body.phoneNumber, body.identifier]) {
    if (typeof raw !== "string" || !raw.trim()) continue;

    const contact = parseContact(raw);
    if (!contact) return { ok: false, error: "Enter a valid email address or phone number." };

    if (contact.kind === "email") email ??= contact.value;
    else phoneNumber ??= contact.value;
  }

  return { ok: true, email, phoneNumber };
}

type ChannelResult = { ok: true; value: string | null | undefined } | { ok: false; error: string };

/**
 * One optional contact field from the 2FA setup form.
 * undefined = not sent (keep what's saved), null = cleared, string = validated value.
 */
export function readChannel(raw: unknown, kind: Contact["kind"]): ChannelResult {
  if (raw === undefined) return { ok: true, value: undefined };
  if (raw === null || (typeof raw === "string" && !raw.trim())) return { ok: true, value: null };

  const contact = typeof raw === "string" ? parseContact(raw) : null;
  if (!contact || contact.kind !== kind) {
    return {
      ok: false,
      error: kind === "email" ? "Enter a valid email address." : "Enter a valid phone number.",
    };
  }
  return { ok: true, value: contact.value };
}
