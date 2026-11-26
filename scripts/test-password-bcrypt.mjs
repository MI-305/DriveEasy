// Quick check of the bcrypt password module. Run with:  node scripts/test-password-bcrypt.mjs
// Change the path below if password.ts lives somewhere other than app/lib.
import { hashPassword, checkPassword, validatePassword } from "../app/lib/password.ts";

const password = "CorrectHorse42";
let failures = 0;

function check(label, passed) {
  console.log(`${label.padEnd(40)} ${passed}`);
  if (!passed) failures++;
}

// 1. Hashing
const stored = await hashPassword(password);
console.log("Stored in database:", stored);
check("Looks like a bcrypt hash ($2b$10$...):", /^\$2[aby]\$10\$/.test(stored));
check("Plain password not stored:", !stored.includes(password));

// 2. Checking logins
check("Correct password accepted:", await checkPassword(stored, password));
check("Wrong password rejected:", !(await checkPassword(stored, "WrongHorse42")));

// 3. Salting: same password gives a different hash each time, and both still work
const stored2 = await hashPassword(password);
check("Same password, different hash:", stored !== stored2);
check("Second hash also accepted:", await checkPassword(stored2, password));

// 4. Account that doesn't exist
check("Missing account rejected:", !(await checkPassword(undefined, password)));

// 5. Timing: a missing account should take about as long as a wrong password
async function time(fn) {
  const start = performance.now();
  await fn();
  return performance.now() - start;
}
const wrongMs = await time(() => checkPassword(stored, "WrongHorse42"));
const missingMs = await time(() => checkPassword(undefined, "WrongHorse42"));
console.log(`Wrong password took ${wrongMs.toFixed(0)} ms, missing account took ${missingMs.toFixed(0)} ms`);
check("Missing account not suspiciously fast:", missingMs > wrongMs / 2);

// 6. Password rules
check("7 characters rejected:", validatePassword("Abc1234") !== null);
check("8 characters accepted:", validatePassword("Abc12345") === null);
check("Over 72 bytes rejected:", validatePassword("a".repeat(73)) !== null);
check("40 accented letters (80 bytes) rejected:", validatePassword("é".repeat(40)) !== null);

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) FAILED.`);
process.exitCode = failures === 0 ? 0 : 1;
