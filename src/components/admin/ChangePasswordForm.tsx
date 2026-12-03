"use client";

import { useState, useTransition } from "react";
import { changePassword } from "@/app/admin/auth-actions";
import { Icon } from "@/components/Icon";
import { MIN_PASSWORD, passwordProblem } from "@/lib/password";
import { btnPrimary, inputCls } from "./ui";

/** Password box with the 👁 show/hide button (same as the login page). */
function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: React.ReactNode;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-md text-text-secondary">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          className={`${inputCls} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          aria-controls={id}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary"
        >
          <Icon name={show ? "visibility_off" : "visibility"} size={20} />
        </button>
      </div>
      {hint}
    </div>
  );
}

/** One live check under the new password ("✓ At least 8 characters"). */
function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-1.5 font-body text-body-sm ${ok ? "text-mint-glow" : "text-text-secondary"}`}>
      <Icon name={ok ? "check_circle" : "remove"} size={16} fill={ok} /> {children}
    </li>
  );
}

export function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const edit = (set: (v: string) => void) => (v: string) => {
    set(v);
    setError(null);
    setDone(false);
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = passwordProblem({ current, next, confirm });
    if (problem) return setError(problem);
    start(async () => {
      const res = await changePassword({ current, next, confirm });
      if (!res.ok) return setError(res.error);
      setCurrent("");
      setNext("");
      setConfirm("");
      setDone(true);
    });
  }

  return (
    <form onSubmit={submit} className="flex max-w-md flex-col gap-4" noValidate>
      <PasswordField id="pw-current" label="Current password" value={current} onChange={edit(setCurrent)} autoComplete="current-password" />
      <PasswordField
        id="pw-new"
        label="New password"
        value={next}
        onChange={edit(setNext)}
        autoComplete="new-password"
        hint={
          <ul className="mt-1 flex flex-col gap-1" aria-label="Password rules">
            <Check ok={next.length >= MIN_PASSWORD}>At least {MIN_PASSWORD} characters</Check>
            <Check ok={next.length > 0 && next !== current}>Different from your current password</Check>
          </ul>
        }
      />
      <PasswordField
        id="pw-confirm"
        label="Type the new password again"
        value={confirm}
        onChange={edit(setConfirm)}
        autoComplete="new-password"
        hint={
          confirm.length > 0 && (
            <p className={`font-body text-body-sm ${confirm === next ? "text-mint-glow" : "text-chili-neon"}`}>
              {confirm === next ? "Passwords match" : "Doesn't match the new password yet"}
            </p>
          )
        }
      />
      {error && (
        <p role="alert" className="rounded-lg bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="flex items-start gap-2 rounded-lg bg-mint-subtle p-3 font-body text-body-sm text-text-primary">
          <Icon name="check_circle" size={18} fill className="mt-0.5 shrink-0 text-mint-glow" />
          <span>
            Password changed. Use the new password next time you log in. Any other phones or computers that were logged in have been logged out.
          </span>
        </p>
      )}
      <button type="submit" disabled={pending} className={btnPrimary}>
        <Icon name="lock" size={18} /> {pending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}
