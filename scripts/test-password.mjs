// Quick test for UA-1.2. Run with: node scripts/test-password.mjs
import { hashPassword, verifyPassword } from "../lib/password.ts";

const stored = await hashPassword("MySecret123");
console.log("Stored in database:", stored);
console.log("Correct password accepted:", await verifyPassword("MySecret123", stored));
console.log("Wrong password rejected:  ", !(await verifyPassword("wrongpass", stored)));
console.log("Same password, different hash:", stored !== (await hashPassword("MySecret123")));