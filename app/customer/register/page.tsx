"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { CredentialForm } from "@/components/auth/CredentialForm";
import { postJson } from "@/app/lib/api";
import { twoFactorUrl } from "@/app/lib/auth";

const FIELDS = [
  { name: "username", label: "Username:" },
  { name: "identifier", label: "Email:", type: "email" },
  { name: "password", label: "Password:", type: "password" },
] as const;

export default function CustomerRegisterPage() {
  const router = useRouter();

  return (
    <AuthShell accountType="customer" active="register">
      <CredentialForm
        fields={FIELDS}
        submitLabel="REGISTER"
        onSubmit={async (values) => {
          const { ok, data, error } = await postJson("/api/customer/register", values);
          if (!ok) return error ?? "Registration failed.";

          const username = data?.customer?.username ?? data?.username ?? values.username;
          router.push(twoFactorUrl("/2FA", username, "customer"));
        }}
      />
    </AuthShell>
  );
}
