"use client";

import { useSearchParams } from "next/navigation";
import { parseAccountType } from "@/app/lib/auth";

/** Reads who is going through 2FA from the URL (accepts old `role` and `userId`/`username` params). */
export function useTwoFactorParams() {
  const params = useSearchParams();
  return {
    identifier: params.get("username") ?? params.get("userId"),
    accountType: parseAccountType(params.get("accountType") ?? params.get("role")),
  };
}
