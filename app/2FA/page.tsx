"use client";

import {Suspense} from "react";
import {useSearchParams, useRouter} from "next/navigation";

function TWOFAPortalContent() {

  const router = useRouter();
  const searchParams = useSearchParams();
  const accountType = searchParams.get("accountType");
  const userId = searchParams.get("userId");

  // Replace line 13 with this:
const handleSubmit = async (e: React.BaseSyntheticEvent<SubmitEvent, HTMLFormElement, HTMLFormElement>) => {
    e.preventDefault();

    const submiter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const actionValue = submiter?.value;

    if (actionValue === "yes") {
        // Forward both role and userId to the setup panel
        router.push(`/2FA/setup?userId=${userId}&role=${accountType}`);
    } else {
        try {
        // 🌟 Tell the backend that this user decided to skip 2FA setup
        const response = await fetch("/api/auth-2fa/setup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
            userId,
            accountType: accountType, // maps cleanly to your backend logic
            action: "skip",
            }),
        });

        if (!response.ok) {
            const data = await response.json();
            alert(data.error || "Failed to update 2FA choice.");
            return;
        }

        // If database status successfully flipped to SKIPPED, proceed to dashboard
        if (accountType === "staff") {
            router.push("/staff/dashboard");
        } else {
            router.push("/customer/dashboard");
        }
        } catch (error) {
        console.error("2FA skip handling error:", error);
        }
    }
  };



  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">
        <div className="w-full max-w-5xl flex-1 h-full bg-white border-3 border-black rounded-xl flex flex-col gap-6">

            <h1 className="w-full flex text-5xl pt-15 px-8 py-5 font-extrabold leading-10 tracking-tight text-black bg-slate-600 backdrop-blur-md border-b border-black rounded-xl shadow-xl">
                DRIVEASY
            </h1>
        
            <div className="w-full flex flex-col items-center justify-center pt-25 text-center gap-4">

                <h2 className="text-4xl font-semibold tracking-tight text-black mb-4">
                    Two-Factor<br />Authentication
                </h2>

                <p className="max-w-xl text-lg font-medium text-gray-700 leading-relaxed">
                    Would you like to setup Two-Factor Authentication (2FA) for your account? 
                    2FA adds an extra layer of security to your account by requiring a second 
                    form of verification in addition to your password. This can help protect your
                    account from unauthorized access, even if your password is compromised.
                </p>

                <form 
                onSubmit={handleSubmit}
                className="w-full flex flex-row gap-4 justify-center mt-8">
                    <button
                        type="submit"
                        value="skip"
                        className="px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                        >
                        SKIP
                    </button>

                    <button
                    type="submit"
                    value="yes"
                    className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                    >
                    YES
                    </button>
                </form>

                <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                    >
                    BACK
                </button>

            </div>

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