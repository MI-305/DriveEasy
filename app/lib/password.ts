import bcrypt from "bcrypt";

const SALT_ROUNDS = 10;
const MIN_LENGTH = 8;
const MAX_BYTES = 72; // bcrypt silently ignores anything past 72 bytes

// Compared against when the account doesn't exist, so response time doesn't reveal that.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, SALT_ROUNDS);

export async function checkPassword(hash: string | undefined, password: string) {
  const matches = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return matches && hash !== undefined;
}

export function validatePassword(password: string): string | null {
  if (password.length < MIN_LENGTH) return `Password must be at least ${MIN_LENGTH} characters.`;
  if (Buffer.byteLength(password) > MAX_BYTES) return `Password must be ${MAX_BYTES} bytes or fewer.`;
  return null;
}
