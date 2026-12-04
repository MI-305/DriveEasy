// `id` is only for staff (the Staff ID they type when registering).
type Identity = { username: string; email: string | null; id?: string };

/** Letters, numbers and dashes, 3 to 36 characters (36 fits the IDs older staff accounts got automatically). */
const STAFF_ID = /^[A-Za-z0-9-]{3,36}$/;

/** Checks a typed Staff ID. Returns an error message, or nothing if it's fine. */
export function validateStaffId(id: string): string | void {
  if (!id) return "Staff ID is required.";
  if (!STAFF_ID.test(id)) return "Staff ID must be 3 to 36 letters, numbers or dashes.";
}

/** `OR` conditions that find any existing account clashing with the new one. */
export function conflictFilter({ username, email, id }: Identity) {
  return [{ username }, ...(email ? [{ email }] : []), ...(id ? [{ id }] : [])];
}

export function conflictMessage(existing: Identity, wanted: Identity, staff = false) {
  const noun = (word: string) => (staff ? `Staff ${word}` : word[0].toUpperCase() + word.slice(1));

  if (wanted.id && existing.id === wanted.id) return "Staff ID is already taken.";
  if (existing.username === wanted.username) return `${noun("username")} is already taken.`;
  if (wanted.email && existing.email === wanted.email) return `${noun("email")} is already registered.`;
  return "An account with these details already exists.";
}

/** Prisma's "unique constraint failed" error: two sign-ups racing past the pre-check. */
export const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
