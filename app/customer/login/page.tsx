"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { CredentialForm } from "@/components/auth/CredentialForm";
import { postJson } from "@/app/lib/api";
import { DASHBOARD, twoFactorUrl } from "@/app/lib/auth";

const FIELDS = [
  { name: "identifier", label: "Email:", type: "email" },
  { name: "password", label: "Password:", type: "password" },
] as const;

export default function CustomerLoginPage() {
  const router = useRouter();

  return (
    <AuthShell accountType="customer" active="login">
      <CredentialForm
        fields={FIELDS}
        submitLabel="LOGIN"
        onSubmit={async (values) => {
          const { ok, data, error } = await postJson("/api/customer/login", values);
          if (!ok) return error ?? "Invalid customer credentials.";

          router.push(
            data?.requires2FA
              ? twoFactorUrl("/2FA/verification", data.username, "customer")
              : DASHBOARD.customer
          );
        }}
      />
    </AuthShell>
  );
}
