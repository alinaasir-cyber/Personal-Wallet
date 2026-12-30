"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  minLength?: number;
  pattern?: string;
  helpText?: string;
  errorText?: string;
  enterKeyHint?: "done" | "next";
  leadingIcon?: React.ReactNode;
  forceLight?: boolean;
}

export function PasswordInput({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  required = true,
  minLength,
  pattern,
  helpText,
  errorText,
  enterKeyHint = "done",
  leadingIcon,
  forceLight = false,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const helpId = useId();
  const errorId = useId();
  const warningId = useId();

  const describedBy = [helpText ? helpId : null, errorText ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="pf-text-control block font-medium text-[var(--foreground)]"
        >
          {label} {required ? <span aria-hidden="true">*</span> : null}
        </label>
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-describedby={warningId}
          className="pf-text-caption inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{visible ? "Hide" : "Show"}</span>
        </button>
        <span id={warningId} className="visually-hidden">
          Warning: showing password displays characters on the screen.
        </span>
      </div>

      {helpText ? (
        <p id={helpId} className="pf-text-caption text-[var(--muted)]">
          {helpText}
        </p>
      ) : null}

      <div className={leadingIcon ? "relative" : undefined}>
        {leadingIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          >
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          minLength={minLength}
          pattern={pattern}
          enterKeyHint={enterKeyHint}
          aria-invalid={errorText ? "true" : "false"}
          aria-describedby={describedBy || undefined}
          data-error={errorId}
          className={`pf-input${leadingIcon ? " pf-input-with-icon" : ""}`}
        />
      </div>

      {errorText ? (
        <p
          id={errorId}
          className={`text-xs font-medium ${forceLight ? "text-red-600" : "text-red-600 dark:text-red-400"}`}
        >
          Error: {errorText}
        </p>
      ) : null}
    </div>
  );
}
