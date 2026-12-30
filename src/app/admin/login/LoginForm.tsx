"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/Icon";
import { login } from "../auth-actions";

const inputCls =
  "min-h-12 w-full rounded-xl bg-surface-field px-4 font-body text-body-md text-text-primary ring-1 ring-border-subtle focus:outline-none focus:ring-2 focus:ring-primary-container";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-text-secondary">Email</span>
        <input name="email" type="email" autoComplete="username" required className={inputCls} />
      </label>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="admin-password" className="font-label text-label-md text-text-secondary">
          Password
        </label>
        <div className="relative">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            className={`${inputCls} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            aria-controls="admin-password"
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-1 flex w-11 items-center justify-center rounded-lg text-text-secondary transition-colors hover:text-text-primary"
          >
            <Icon name={showPassword ? "visibility_off" : "visibility"} size={20} />
          </button>
        </div>
      </div>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="relative isolate min-h-12 overflow-hidden rounded-full bg-primary-container font-label text-label-lg text-on-primary-container"
      >
        {pending && <span aria-hidden className="busy-band" />}
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
