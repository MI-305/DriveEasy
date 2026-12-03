"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { logOut, switchPortal } from "@/app/lib/accountActions";

type Role = "customer" | "staff";

/** 2FA state for the menu: on, or a link to set it up. */
export type TwoFactorInfo = { active: boolean; setupHref: string };

type Props = {
  role: Role;
  name: string;
  email?: string | null;
  twoFactor?: TwoFactorInfo | null;
};

export default function AccountMenu({ role, name, email, twoFactor }: Props) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isLeaving, startLeaving] = useTransition();

  // Runs the server action, then does a full page load (not a client-side navigation)
  // so nothing from the previous account stays in memory, such as a filled-in 2FA form.
  const leaveTo = (action: () => Promise<string>) =>
    startLeaving(async () => {
      const path = await action();
      window.location.replace(path);
    });

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Focus the first item when the menu opens
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
  }, [open]);

  // Arrow-key navigation between items
  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  const otherPortal: { target: Role; label: string } =
    role === "customer"
      ? { target: "staff", label: "Switch to staff portal" }
      : { target: "customer", label: "Switch to customer portal" };

  const itemClass =
    "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-white/90 hover:bg-white/10 focus:bg-white/10 focus:outline-none";

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="rounded-full p-0.5 transition hover:ring-4 hover:ring-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-400 aria-expanded:ring-4 aria-expanded:ring-white/20"
      >
        <Initials name={name} />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Account menu"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full mt-2 w-72 overflow-hidden rounded-xl border border-white/10 bg-slate-900/95 py-2 text-white shadow-2xl backdrop-blur-md"
        >
          {/* Current account */}
          <div className="flex items-center gap-3 px-4 pb-3 pt-1">
            <Initials name={name} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{name}</p>
              {email && <p className="truncate text-xs text-white/60">{email}</p>}
              <span className="mt-1 inline-block rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">
                {role}
              </span>
            </div>
          </div>

          <div className="my-1 h-px bg-white/10" />

          {/* Two-factor authentication: a status line when on, a setup link when not */}
          {twoFactor?.active && (
            <p className="flex items-center gap-3 px-4 py-2.5 text-sm text-emerald-300">
              <Icon>✓</Icon>
              Two-factor authentication on
            </p>
          )}
          {twoFactor && !twoFactor.active && (
            <a href={twoFactor.setupHref} role="menuitem" className={itemClass}>
              <Icon>🔒</Icon>
              <span className="flex-1">Set up two-factor authentication</span>
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Recommended
              </span>
            </a>
          )}

          {/* Switch portal: opens the other portal's login page */}
          <button
            type="button"
            role="menuitem"
            disabled={isLeaving}
            onClick={() => leaveTo(() => switchPortal(otherPortal.target))}
            className={`${itemClass} disabled:opacity-50`}
          >
            <Icon>⇄</Icon>
            {otherPortal.label}
          </button>

          <div className="my-1 h-px bg-white/10" />

          {/* Log out */}
          <button
            type="button"
            role="menuitem"
            disabled={isLeaving}
            onClick={() => leaveTo(() => logOut(role))}
            className={`${itemClass} text-red-400 hover:bg-red-500/10 focus:bg-red-500/10 disabled:opacity-50`}
          >
            <Icon>⎋</Icon>
            {isLeaving ? "Signing out…" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}

function Initials({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const dims = size === "lg" ? "h-11 w-11 text-base" : "h-9 w-9 text-sm";
  return (
    <span
      aria-hidden="true"
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-blue-500 font-bold text-white`}
    >
      {initials || "?"}
    </span>
  );
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="inline-flex w-5 justify-center text-base">
      {children}
    </span>
  );
}
