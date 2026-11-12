"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";

export const CODE_LENGTH = 6;

const digitStyles =
  "w-12 h-14 max-w-[3rem] flex-none text-center rounded-lg bg-black/40 border border-slate-600 text-black placeholder-white/30 text-xl focus:outline-none focus:border-indigo-500 transition-colors";

type Props = {
  digits: string[];
  onChange: (digits: string[]) => void;
  disabled?: boolean;
};

/** Row of single-digit boxes with auto-advance, arrow/backspace navigation and paste support. */
export function CodeInput({ digits, onChange, disabled }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const last = digits.length - 1;

  const focusAt = (index: number) => refs.current[index]?.focus();

  const handleChange = (raw: string, index: number) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next);
    if (digit && index < last) focusAt(index + 1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) focusAt(index - 1);
    if (e.key === "ArrowLeft" && index > 0) focusAt(index - 1);
    if (e.key === "ArrowRight" && index < last) focusAt(index + 1);
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, digits.length);
    if (!pasted) return;
    e.preventDefault();
    onChange(digits.map((_, i) => pasted[i] ?? ""));
    focusAt(Math.min(pasted.length, last));
  };

  return (
    <div role="group" aria-label="Verification code" className="flex flex-row items-center justify-start gap-3">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={index === 0}
          maxLength={1}
          value={digit}
          disabled={disabled}
          placeholder="-"
          aria-label={`Digit ${index + 1}`}
          onChange={(e) => handleChange(e.target.value, index)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          onPaste={handlePaste}
          className={digitStyles}
        />
      ))}
    </div>
  );
}
