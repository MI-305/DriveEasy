import Link from "next/link";
import AccountMenu from "./AccountMenu";

type Props = {
  role: "customer" | "staff";
  name: string;
  email?: string | null;
  phone?: string | null;
};

const shell = "sticky top-0 z-40 w-full border-b border-white/10 bg-slate-900/60 backdrop-blur-md";
const inner = "mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-6 px-6";

export default function TopBar({ role, name, email, phone }: Props) {
  const home = role === "staff" ? "/staff/dashboard" : "/customer/dashboard";

  return (
    <header className={shell}>
      <div className={inner}>
        <Link href={home} className="text-lg font-extrabold tracking-tight text-white hover:text-emerald-300">
          {role === "staff" ? "Staff Portal" : "Customer Portal"}
        </Link>
        <AccountMenu role={role} name={name} email={email} phone={phone} />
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
