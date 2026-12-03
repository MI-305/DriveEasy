"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { CredentialForm } from "@/components/auth/CredentialForm";
import { postJson } from "@/app/lib/api";
import { twoFactorUrl } from "@/app/lib/auth";

const FIELDS = [
  { name: "id", label: "Staff ID:" },
  { name: "username", label: "Username:" },
  { name: "identifier", label: "Email:", type: "email" },
  { name: "password", label: "Password:", type: "password" },
] as const;

export default function StaffRegisterPage() {
  const router = useRouter();

  return (
    <AuthShell accountType="staff" active="register">
      <CredentialForm
        fields={FIELDS}
        submitLabel="REGISTER"
        onSubmit={async (values) => {
          const { ok, data, error } = await postJson("/api/staff/register", values);
          if (!ok) return error ?? "Staff creation failed.";

          const userId = data?.staff?.id ?? values.id;
          router.push(twoFactorUrl("/2FA", userId, "staff"));
        }}
      />
    </AuthShell>
  );
}
