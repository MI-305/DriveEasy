type Identity = { username: string; email: string | null };

/** `OR` conditions that find any existing account clashing with the new one. */
export function conflictFilter({ username, email }: Identity) {
  return [{ username }, ...(email ? [{ email }] : [])];
}

export function conflictMessage(existing: Identity, wanted: Identity, staff = false) {
  const noun = (word: string) => (staff ? `Staff ${word}` : word[0].toUpperCase() + word.slice(1));

  if (existing.username === wanted.username) return `${noun("username")} is already taken.`;
  if (wanted.email && existing.email === wanted.email) return `${noun("email")} is already registered.`;
  return "An account with these details already exists.";
}

/** Prisma's "unique constraint failed" error: two sign-ups racing past the pre-check. */
export const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
