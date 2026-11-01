"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";

export default function CustomerPortal() {
    
  const[loginData, setLoginData] = useState({
        username: "",
        emailOrPhone: "",
        password: ""
  });

  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Explicitly casting name as a key of your state object
    const name = e.target.name as keyof typeof loginData; 
    const { value } = e.target;

    setLoginData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/customer/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginData.username,
          password: loginData.password,
          // Send both variants to guarantee your backend catches it perfectly!
          identifier: loginData.emailOrPhone || undefined,
          emailOrPhone: loginData.emailOrPhone || undefined,
          email: loginData.emailOrPhone || undefined,
        }),
      });


      // 1. Grab raw text first to prevent crashing on empty backend responses
      const text = await response.text();
      if (!text) {
        return alert("Server sent back an empty response. Check your terminal backend console errors!");
      }

      // 2. Parse the verified text safely into a JSON object
      const data = JSON.parse(text);
      if (!response.ok) return alert(data.error || "Registration failed.");

      // 3. Optional chaining (?.) prevents a crash if data.customer doesn't exist
      const targetUsername = data?.customer?.username || data?.username || loginData.username;

      // 4. Safely push routing using the verified username string
      router.push(`/2FA?userId=${targetUsername}&accountType=customer`);


    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">

        <div className="w-full max-w-3xl flex justify-center flex-row flex-shrink-0">
            <Link 
            href="/customer/login"
            className="flex-1 text-center justify-center text-5xl font-extrabold tracking-tight text-white px-16 py-2.5 bg-white/10 backdrop-blur-md border-3 border-black rounded-t-xl shadow-xl hover:border-emerald-500">
              Login
            </Link>
            <Link 
            href="/customer/register"
            className="flex-1 text-center justify-center text-5xl font-extrabold tracking-tight text-white px-16 py-2.5 bg-white/10 backdrop-blur-md border-3 border-emerald-700 rounded-t-xl shadow-xl hover:border-emerald-500">
              Register
            </Link>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-5xl flex-1 h-full bg-white/10 border-3 border-black rounded-xl shadow-xl flex flex-col gap-6">
          
          <div className="items-start px-32.5 pt-35 text-3xl font-semibold">
            <label htmlFor="username">Username:</label>
            <input
              type="text"
              id="username"
              name="username"
              value={loginData.username}
              onChange={handleChange}
              className="mt-3 w-full px-4 py-3 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
              required
            />
          </div>

          <div className="items-start px-32.5 text-3xl font-semibold">
            <label htmlFor="emailOrPhone">Email/Phone Number:</label>
            <input
              type="text"
              id="emailOrPhone"
              name="emailOrPhone"
              value={loginData.emailOrPhone}
              onChange={handleChange}
              className="mt-3 w-full px-4 py-3 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
              required
            />
          </div>

          <div className="items-left px-32.5 text-3xl font-semibold">
            <label htmlFor="password">Password: </label>
            <input
              type="password"
              id="password"
              name="password"
              value={loginData.password}
              onChange={handleChange}
              className="mt-3 w-full px-4 py-3 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors"
              required
            />
          </div>

          <div className="w-full flex flex-row gap-4 justify-center mt-8">
            <Link
              href="/"
              className="px-6 py-3 bg-white/5 text-white font-semibold rounded-lg hover:bg-emerald-400 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
            >
              BACK
            </Link>

            <button
                type="submit"
                className="px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-500 focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
                >
                REGISTER
            </button>
          </div>

        </form>


    </div>
  );
}