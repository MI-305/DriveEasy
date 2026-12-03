"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { buttonStyles, errorStyles, inputStyles } from "../layouts/styles";

export type FieldConfig<K extends string> = {
  name: K;
  label: string;
  type?: "text" | "password" | "email";
};

type Props<K extends string> = {
  fields: readonly FieldConfig<K>[];
  submitLabel: string;
  /** Return an error message to display, or nothing on success. */
  onSubmit: (values: Record<K, string>) => Promise<string | void>;
};

export function CredentialForm<K extends string>({ fields, submitLabel, onSubmit }: Props<K>) {
  const [values, setValues] = useState(
    () => Object.fromEntries(fields.map((f) => [f.name, ""])) as Record<K, string>
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const message = await onSubmit(values);
      if (message) setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-5xl flex-1 bg-white/10 border-3 border-black rounded-xl shadow-xl flex flex-col gap-6"
    >
      {fields.map((field, i) => (
        <div
          key={field.name}
          className={`items-start px-32.5 text-3xl font-semibold ${i === 0 ? "pt-35" : ""}`}
        >
          <label htmlFor={field.name}>{field.label}</label>
          <input
            id={field.name}
            name={field.name}
            type={field.type ?? "text"}
            value={values[field.name]}
            onChange={handleChange}
            className={inputStyles}
            required
          />
        </div>
      ))}

      {error && (
        <p role="alert" className={errorStyles}>
          {error}
        </p>
      )}

      <div className="w-full flex flex-row gap-4 justify-center mt-8">
        <Link href="/" className={buttonStyles.back}>
          BACK
        </Link>
        <button type="submit" disabled={loading} className={buttonStyles.primary}>
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
