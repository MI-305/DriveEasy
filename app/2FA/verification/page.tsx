"use client";

import {useState, useRef, Suspense} from "react";
import {useSearchParams, useRouter} from "next/navigation";
import Link from "next/link";

function TWOFAPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accountType = searchParams.get("accountType");

  const[code, setCode] = useState<string[]>(new Array(6).fill(""));
  const[errorMsg, setErrorMsg] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleInputChange = (value: string, index: number) => {
    if (isNaN(Number(value))) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifySubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (code.some((digit) => digit === "")) {
      setErrorMsg("Please fill out all 6 code slots to proceed with authentication.");
      return;
    }

    setErrorMsg("");
    const finalMergedCode = code.join("");
    console.log("Submitting Verification Token Request:", finalMergedCode);

    try {
      const userId = searchParams.get("userId");

      // 🌟 Confirm the code typed matches the one saved in your database
      const response = await fetch("/api/auth-2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          accountType: accountType,
          code: finalMergedCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.error || "Verification failed. The code may be incorrect or expired.");
        return;
      }

      // Code matched, database cleared, and security cookies are planted! 
      if (accountType === "staff") {
        router.push("/staff/dashboard");
      } else {
        router.push("/customer/dashboard");
      }

    } catch (error) {
      console.error("Verification processing error:", error);
      setErrorMsg("An unexpected verification processing failure occurred.");
    }
  };



  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
        <div className="w-full max-w-5xl flex-1 h-full bg-white border-3 border-black rounded-xl flex flex-col gap-6 h-auto">

            <h1 className="w-full flex text-5xl pt-15 px-8 py-5 font-extrabold leading-10 tracking-tight text-black bg-slate-600 backdrop-blur-md border-b border-black roundex-xl shadow-xl">
                DRIVEASY
            </h1>
        
            <form 
            onSubmit={handleVerifySubmit}
            className="w-full flex flex-col items-center justify-center pt-25 text-center gap-4">

                <h2 className="text-4xl font-semibold tracking-tight text-black mb-4">
                    Two-Factor<br />Authentication
                </h2>

                <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
                    Enter 6-digit verification code.
                </p>

                {errorMsg && (
                  <p className="text-red-600 font-semibold mb-4 text-sm bg-red-50 px-4 py-2 rounded-lg border border-red-200">
                    {errorMsg}
                  </p>
                )}

                <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-6 items-center w-full max-w-md text-3xl text-black font-semibold mb-8">
                  <label htmlFor="verificationCode">Code:</label>
                  <div className="flex flex-row items-center justify-start gap-3">
                    {code.map((digit, index) => (
                      <input
                        key={index}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        ref={(el) => { inputRefs.current[index] = el; }}
                        onChange={(e) => handleInputChange(e.target.value, index)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        placeholder= "-"
                        className="w-12 h-14 max-w-[3rem] flex-none text-center rounded-lg bg-black/40 border border-slate-600 text-black placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
                      />
                    ))}
                  </div>
                </div>

                <div className="w-full flex flex-row gap-4 justify-center mt-8">
                    <button
                        type="button"
                        onClick={() => router.back()}
                        className="px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                        >
                        BACK
                    </button>

                    <button
                    type="submit"
                    className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                    >
                    VERIFY
                    </button>
                </div>

            </form>


        </div>
    </div>
  );
}

export default function TWOFAPortal() {
  return(
    <Suspense fallback={<div className="h-screen w-full bg-slate-900 text-white flex items-center justify-center">Loading portal security...</div>}>
      <TWOFAPortalContent />
    </Suspense>
  )
}