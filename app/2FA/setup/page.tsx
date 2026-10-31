"use client";

import {useState, Suspense} from "react";
import {useSearchParams, useRouter} from "next/navigation";
import Link from "next/link";

function TWOFAPortalContent() {
  const[verificationData, setVerificationData] = useState({
    email: "",
    phoneNumber: ""
  });

  const router = useRouter();
  const searchParams = useSearchParams();
  const accountType = searchParams.get("accountType");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!verificationData.email.trim() && !verificationData.phoneNumber.trim()) {
      setErrorMsg("Please provide either an email address and/or a phone number to continue.");
      return;
    }

    setErrorMsg("");
    console.log("Submitting Verification Data:", verificationData);

    try {
      const userId = searchParams.get("userId");
      const accountType = searchParams.get("accountType");

      // 🌟 Send preferred 2FA routes to your MySQL backend
      const response = await fetch("/api/auth-2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          accountType: accountType,
          action: "initialize",
          email: verificationData.email || undefined,
          phoneNumber: verificationData.phoneNumber || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(data.error || "Failed to initialize 2FA routing settings.");
        return;
      }

      // Forward them to the text block input screen to verify the code they just received
      router.push(`/2FA/verification?userId=${userId}&accountType=${accountType}`);

    } catch (error) {
      console.error("2FA initial transmission error:", error);
      setErrorMsg("A connectivity breakdown occurred. Try again.");
    }
  };


  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
        <div className="w-full max-w-5xl flex-1 h-full bg-white border-3 border-black rounded-xl flex flex-col gap-6">

            <h1 className="w-full flex text-5xl pt-15 px-8 py-5 font-extrabold leading-10 tracking-tight text-black bg-slate-600 backdrop-blur-md border-b border-black rounded-xl shadow-xl">
                DRIVEASY
            </h1>
        
            <form 
            onSubmit={handleSubmit}
            className="w-full flex flex-col items-center justify-center pt-25 text-center gap-4">

                <h2 className="text-4xl font-semibold tracking-tight text-black mb-4">
                    Two-Factor<br />Authentication
                </h2>

                <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
                    Enter email and/or phone number for 2FA verification. A verification code 
                    will be sent to the provided email and/or phone number. Please enter the code 
                    in the next step to complete the 2FA setup process.
                </p>

                {errorMsg && (
                  <p className="text-red-600 font-semibold mb-4 text-sm bg-red-50 px-4 py-2 rounded-lg border border-red-200">
                    {errorMsg}
                  </p>
                )}

                <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-6 items-center w-full max-w-md text-3xl text-black font-semibold mb-8">
                  <label htmlFor="email">Email:</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={verificationData.email}
                    onChange={(e) => setVerificationData((prev) => ({
                      ...prev,
                      email: e.target.value
                    }))}
                    className="px-4 py-3 rounded-lg bg-black/40 border border-slate-600 text-black placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
                  />

                  <label htmlFor="phoneNumber">Phone Number:</label>
                  <input
                    type="tel"
                    id="phoneNumber"
                    name="phoneNumber"
                    value={verificationData.phoneNumber}
                    onChange={(e) => setVerificationData((prev) => ({
                      ...prev,
                      phoneNumber: e.target.value
                    }))}
                    className="px-4 py-3 rounded-lg bg-black/40 border border-slate-600 text-black placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
                  />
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
                    NEXT STEP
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