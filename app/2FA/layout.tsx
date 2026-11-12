import { Suspense, type ReactNode } from "react";

// One Suspense boundary for every /2FA page that calls useSearchParams().
export default function TwoFactorLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-full bg-slate-900 text-white flex items-center justify-center">
          Loading portal security...
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
