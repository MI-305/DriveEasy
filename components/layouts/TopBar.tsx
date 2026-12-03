import Link from "next/link";
import { twoFactorUrl } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { readSessionCookie } from "@/app/lib/session";
import AccountMenu, { type TwoFactorInfo } from "./AccountMenu";

type Props = {
  role: "customer" | "staff";
  name: string;
  email?: string | null;
};

const shell = "sticky top-0 z-40 w-full border-b border-white/10 bg-slate-900/60 backdrop-blur-md";
const inner = "mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-6 px-6";

/** Whether the signed-in account has 2FA on, and where to set it up if not. */
async function readTwoFactor(role: Props["role"]): Promise<TwoFactorInfo | null> {
  const session = await readSessionCookie(role);
  if (!session) return null;

  const select = { twoFactorStatus: true } as const;
  const account =
    role === "customer"
      ? await db.customer.findUnique({ where: { username: session.id }, select })
      : await db.staff.findUnique({ where: { id: session.id }, select });
  if (!account) return null;

  return {
    active: account.twoFactorStatus === "ACTIVE",
    setupHref: twoFactorUrl("/2FA/setup", session.id, role),
  };
}

/** Use inside <Suspense fallback={<TopBarSkeleton />}>. */
export default async function TopBar({ role, name, email }: Props) {
  const twoFactor = await readTwoFactor(role);
  const home = role === "staff" ? "/staff/dashboard" : "/customer/dashboard";

  return (
    <header className={shell}>
      <div className={inner}>
        <Link href={home} className="text-lg font-extrabold tracking-tight text-white hover:text-emerald-300">
          {role === "staff" ? "Staff Portal" : "Customer Portal"}
        </Link>
        <AccountMenu role={role} name={name} email={email} twoFactor={twoFactor} />
      </div>
    </header>
  );
}

/** Same height as TopBar, shown while the signed-in user is loading. */
export function TopBarSkeleton() {
  return (
    <header className={shell}>
      <div className={inner}>
        <span className="h-5 w-32 animate-pulse rounded bg-white/10" />
        <span className="h-9 w-9 animate-pulse rounded-full bg-white/10" />
      </div>
    </header>
  );
}
