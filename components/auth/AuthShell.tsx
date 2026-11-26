import Link from "next/link";
import type { ReactNode } from "react";
import type { AccountType } from "@/app/lib/auth";

const tabStyles =
  "flex-1 text-center text-5xl font-extrabold tracking-tight text-white px-16 py-2.5 bg-white/10 backdrop-blur-md border-3 rounded-t-xl shadow-xl hover:border-emerald-500";

const TABS = [
  { key: "login", label: "Login" },
  { key: "register", label: "Register" },
] as const;

type Props = {
  accountType: AccountType;
  active: (typeof TABS)[number]["key"];
  children: ReactNode;
};

/** Gradient page + Login/Register tabs shared by all four credential pages. */
export function AuthShell({ accountType, active, children }: Props) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center pt-10 pb-10 px-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
      <nav className="w-full max-w-3xl flex flex-row flex-shrink-0">
        {TABS.map(({ key, label }) => (
          <Link
            key={key}
            href={`/${accountType}/${key}`}
            className={`${tabStyles} ${active === key ? "border-emerald-700" : "border-black"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
