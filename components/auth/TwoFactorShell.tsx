import type { ReactNode } from "react";

/** White card with the DRIVEASY header and "Two-Factor Authentication" title. */
export function TwoFactorShell({ children }: { children: ReactNode }) {
  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
      <div className="w-full max-w-5xl flex-1 bg-white border-3 border-black rounded-xl flex flex-col gap-6">
        <h1 className="w-full flex text-5xl pt-15 px-8 py-5 font-extrabold leading-10 tracking-tight text-black bg-slate-600 backdrop-blur-md border-b border-black rounded-xl shadow-xl">
          DRIVEASY
        </h1>

        <div className="w-full flex flex-col items-center justify-center pt-25 text-center gap-4">
          <h2 className="text-4xl font-semibold tracking-tight text-black mb-4">
            Two-Factor
            <br />
            Authentication
          </h2>
          {children}
        </div>
      </div>
    </div>
  );
}
