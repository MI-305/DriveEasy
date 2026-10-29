"use client";

import {useState} from "react";

export default function CustomerPortal() {
  const[loginData, setLoginData] = useState({
            emailOrPhone: "",
            password: ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log("Submitted Login Data:", loginData)
  }

  return (
    <div className="h-screen w-full flex flex-col items-center pt-10 pb-4 bg-gradient-to-br from-indigo-900 via-slate-800 to-blue-900">

        <div className="w-full max-w-3xl flex justify-center flex-row flex-shrink-0">
            <h1 className="flex-1 text-center justify-center text-5xl font-extrabold tracking-tight text-white-950 px-16 py-2.5 bg-white/10 backdrop-blur-md border-3 border-black rounded-t-xl shadow-xl">Login</h1>
            <h2 className="flex-1 text-center justify-center text-5xl font-extrabold tracking-tight text-white-950 px-16 py-2.5 bg-white/10 backdrop-blur-md border-3 border-black rounded-t-xl shadow-xl">Register</h2>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-5xl flex-1 h-full bg-white/10 border-3 border-black rounded-xl shadow-xl flex flex-col gap-6 h-auto">
          
          <div className="items-left px-32.5 pt-35 text-3xl font-semibold">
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

          <div className="w-full flex justify-center mt-8">
            <button
              type="submit"
              className="px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              LOGIN
            </button>
          </div>

        </form>


    </div>
  );
}

