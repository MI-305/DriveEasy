"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TwoFactorShell } from "@/components/auth/TwoFactorShell";
import { buttonStyles, errorStyles } from "@/components/layouts/styles";
import { useTwoFactorParams } from "@/hooks/useTwoFactorParams";
import { postJson } from "@/app/lib/api";
import { twoFactorIdentity, twoFactorUrl } from "@/app/lib/auth";

const inputStyles =
  "px-4 py-3 rounded-lg bg-black/40 border border-slate-600 text-black placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function TwoFactorSetupPage() {
  const router = useRouter();
  const { identifier, accountType } = useTwoFactorParams();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const address = email.trim();
    if (!address) {
      return setError("Please enter an email address to continue.");
    }
    if (!EMAIL.test(address)) {
      return setError("Please enter a valid email address.");
    }
    if (!identifier) {
      return setError("Missing required tracking parameters from login context.");
    }

    setError("");
    setLoading(true);
    const { ok, error } = await postJson("/api/auth-2fa/setup", {
      ...twoFactorIdentity(identifier, accountType),
      action: "initialize",
      email: address,
    });

    if (!ok) {
      setError(error ?? "Failed to initialize 2FA routing settings.");
      setLoading(false);
      return;
    }
    router.push(twoFactorUrl("/2FA/verification", identifier, accountType));
  };

  return (
    <TwoFactorShell>
      <form onSubmit={handleSubmit} className="w-full flex flex-col items-center gap-4">
        <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
          Enter your email address for 2FA verification. A verification code will be sent to this
          email. Please enter the code in the next step to complete the 2FA setup process.
        </p>

        {error && (
          <p role="alert" className={errorStyles}>
            {error}
          </p>
        )}

        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-6 items-center w-full max-w-md text-3xl text-black font-semibold mb-8">
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            className={inputStyles}
          />
        </div>

        <div className="w-full flex flex-row gap-4 justify-center mt-8">
          <button type="button" onClick={() => router.back()} className={buttonStyles.secondary}>
            BACK
          </button>
          <button type="submit" disabled={loading} className={buttonStyles.primary}>
            NEXT STEP
          </button>
        </div>
      </form>
    </TwoFactorShell>
  );
}
