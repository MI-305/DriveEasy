"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CodeInput, CODE_LENGTH } from "@/components/auth/CodeInput";
import { TwoFactorShell } from "@/components/auth/TwoFactorShell";
import { buttonStyles, errorStyles } from "@/components/layouts/styles";
import { useTwoFactorParams } from "@/hooks/useTwoFactorParams";
import { postJson } from "@/app/lib/api";
import { DASHBOARD, twoFactorIdentity } from "@/app/lib/auth";

export default function TwoFactorVerificationPage() {
  const router = useRouter();
  const { identifier, accountType } = useTwoFactorParams();

  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (digits.some((d) => !d)) {
      return setError(`Please fill out all ${CODE_LENGTH} code slots to proceed with authentication.`);
    }
    if (!identifier) {
      return setError("Missing account details. Please log in again.");
    }

    setError("");
    setLoading(true);
    const { ok, error } = await postJson("/api/auth-2fa/verify", {
      ...twoFactorIdentity(identifier, accountType),
      code: digits.join(""),
    });

    if (!ok) {
      setError(error ?? "Verification failed. The code may be incorrect or expired.");
      setLoading(false);
      return;
    }
    // The route has set the session cookie by now.
    router.push(DASHBOARD[accountType]);
  };

  return (
    <TwoFactorShell>
      <form onSubmit={handleSubmit} className="w-full flex flex-col items-center gap-4">
        <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
          Enter {CODE_LENGTH}-digit verification code.
        </p>

        {error && (
          <p role="alert" className={errorStyles}>
            {error}
          </p>
        )}

        <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-6 items-center w-full max-w-md text-3xl text-black font-semibold mb-8">
          <span>Code:</span>
          <CodeInput digits={digits} onChange={setDigits} disabled={loading} />
        </div>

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
