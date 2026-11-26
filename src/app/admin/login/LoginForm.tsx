"use client";

import { useActionState } from "react";
import { login } from "../auth-actions";

const inputCls =
  "min-h-12 w-full rounded-xl bg-surface-elevated px-4 font-body text-body-md text-text-primary ring-1 ring-border-subtle focus:outline-none focus:ring-2 focus:ring-primary-container";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-text-secondary">Email</span>
        <input name="email" type="email" autoComplete="username" required className={inputCls} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-text-secondary">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </label>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-full bg-primary-container font-label text-label-lg text-on-primary-container disabled:opacity-60"
      >
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
