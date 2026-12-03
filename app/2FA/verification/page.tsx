"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CodeInput, CODE_LENGTH } from "@/components/auth/CodeInput";
import { TwoFactorShell } from "@/components/auth/TwoFactorShell";
import { buttonStyles, errorStyles } from "@/components/layouts/styles";
import { useTwoFactorParams } from "@/hooks/useTwoFactorParams";
import { DASHBOARD, RESEND_WAIT_SECONDS } from "@/app/lib/auth";

/** POST JSON and keep the whole reply, including extra fields on errors (needsNewCode, retryAfter). */
async function post(url: string, body: object = {}) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: "Couldn't reach the server. Check your connection and try again." } };
  }
}

const emptyCode = () => Array<string>(CODE_LENGTH).fill("");

export default function TwoFactorVerificationPage() {
  const router = useRouter();
  const { accountType } = useTwoFactorParams();

  const [digits, setDigits] = useState<string[]>(emptyCode);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  // A code was just sent to get here, so the first "new code" is available after the wait.
  const [cooldown, setCooldown] = useState(RESEND_WAIT_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (digits.some((d) => !d)) {
      return setError(`Please fill out all ${CODE_LENGTH} code slots.`);
    }

    setError("");
    setNotice("");
    setLoading(true);
    const { ok, data } = await post("/api/auth-2fa/verify", { code: digits.join("") });

    if (!ok) {
      setError(data?.error ?? "Verification failed. The code may be incorrect or expired.");
      setDigits(emptyCode());
      if (data?.needsNewCode) setCooldown(0); // locked out or expired: allow a new code right away
      setLoading(false);
      return;
    }
    // The route has set the session cookie by now.
    router.push(DASHBOARD[accountType]);
  };

  const handleResend = async () => {
    setError("");
    setNotice("");
    setSending(true);
    const { ok, data } = await post("/api/auth-2fa/resend");
    setSending(false);

    if (!ok) {
      setError(data?.error ?? "Couldn't send a new code. Please try again.");
      if (typeof data?.retryAfter === "number") setCooldown(data.retryAfter);
      return;
    }
    setDigits(emptyCode());
    setNotice(`A new code was sent to ${data?.sentTo ?? "your email"}.`);
    setCooldown(typeof data?.retryAfter === "number" ? data.retryAfter : RESEND_WAIT_SECONDS);
  };

  return (
    <TwoFactorShell>
      <form onSubmit={handleSubmit} className="w-full flex flex-col items-center gap-4">
        <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
          Enter the {CODE_LENGTH}-digit verification code sent to your email.
        </p>

        {error && (
          <p role="alert" className={errorStyles}>
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-lg font-semibold text-emerald-700">
            {notice}
          </p>
        )}

        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-6 items-center w-full max-w-md text-3xl text-black font-semibold">
          <span>Code:</span>
          <CodeInput digits={digits} onChange={setDigits} disabled={loading} />
        </div>

        {/* Send a new code */}
        <p className="text-base text-gray-700">
          Didn&apos;t get it, or the code stopped working?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={sending || cooldown > 0}
            className="font-semibold text-indigo-700 underline hover:text-indigo-900 disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
          >
            {sending ? "Sending…" : cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
          </button>
        </p>

        <div className="w-full flex flex-row gap-4 justify-center mt-8">
          <button type="button" onClick={() => router.back()} className={buttonStyles.secondary}>
            BACK
          </button>
          <button type="submit" disabled={loading} className={buttonStyles.primary}>
            VERIFY
          </button>
        </div>
      </form>
    </TwoFactorShell>
  );
}
