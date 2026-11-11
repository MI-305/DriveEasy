// UA-1.2: This is the password hashing section
// Passwords will never be saved as plain text. We save a "salt:hash" string instead
// built into Node.js, so no extra package is needed
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const SALT_LENGTH = 16; 
const KEY_LENGTH = 64; 

function scryptAsync(password: string, salt: Buffer, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

// Turns a plain password into "salt:hash" to store in the database.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

// Checks a login attempt against the stored "salt:hash". Returns true if it matches.
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, salt, expected.length);

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}