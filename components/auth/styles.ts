const focusRing =
  "focus:outline focus:outline-2 focus:outline-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black";

const button = `px-6 py-3 font-semibold rounded-lg text-white disabled:opacity-50 ${focusRing}`;

export const buttonStyles = {
  back: `${button} bg-white/5 hover:bg-emerald-400`,
  primary: `${button} bg-emerald-600 hover:bg-emerald-400`,
  secondary: `${button} bg-slate-600 hover:bg-slate-400`,
  danger: `${button} bg-red-600 hover:bg-red-400`,
};

export const inputStyles =
  "mt-3 w-full px-4 py-3 rounded-lg bg-black/40 border border-white/20 text-white placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors";

export const errorStyles =
  "mx-auto text-red-600 font-semibold text-sm bg-red-50 px-4 py-2 rounded-lg border border-red-200";
