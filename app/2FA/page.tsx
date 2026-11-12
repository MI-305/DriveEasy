"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TwoFactorShell } from "@/components/auth/TwoFactorShell";
import { buttonStyles, errorStyles } from "@/components/layouts/styles";
import { useTwoFactorParams } from "@/hooks/useTwoFactorParams";
import { postJson } from "@/app/lib/api";
import { DASHBOARD, twoFactorIdentity, twoFactorUrl } from "@/app/lib/auth";

export default function TwoFactorChoicePage() {
  const router = useRouter();
  const { identifier, accountType } = useTwoFactorParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSetup = () => {
    if (!identifier) return setError("Missing account details. Please log in again.");
    router.push(twoFactorUrl("/2FA/setup", identifier, accountType));
  };

  const handleSkip = async () => {
    if (!identifier) return setError("Missing account details. Please log in again.");

    setError("");
    setLoading(true);
    const { ok, error } = await postJson("/api/auth-2fa/setup", {
      ...twoFactorIdentity(identifier, accountType),
      action: "skip",
    });

    if (!ok) {
      setError(error ?? "Failed to update 2FA choice.");
      setLoading(false);
      return;
    }
    router.push(DASHBOARD[accountType]);
  };

  return (
    <TwoFactorShell>
      <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
        Would you like to setup Two-Factor Authentication (2FA) for your account? 2FA adds an extra
        layer of security to your account by requiring a second form of verification in addition to
        your password. This can help protect your account from unauthorized access, even if your
        password is compromised.
      </p>

      {error && (
        <p role="alert" className={errorStyles}>
          {error}
        </p>
      )}

      <div className="w-full flex flex-row gap-4 justify-center mt-8">
        <button type="button" onClick={handleSkip} disabled={loading} className={buttonStyles.secondary}>
          SKIP
        </button>
        <button type="button" onClick={handleSetup} disabled={loading} className={buttonStyles.primary}>
          YES
        </button>
      </div>

      <button type="button" onClick={() => router.back()} className={buttonStyles.danger}>
        BACK
      </button>
    </TwoFactorShell>
  );
}
