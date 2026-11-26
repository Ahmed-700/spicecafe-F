"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createStaff, resetStaffPassword, updateStaff } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { formatDateTime } from "@/lib/format";
import type { StaffRole } from "@/lib/types";
import { Badge, btnPrimary, btnSecondary, Card, Field, inputCls } from "./ui";

type Member = { user_id: string; name: string; email: string | null; role: StaffRole; is_active: boolean; last_login_at: string | null };

export function StaffManager({ members, meId }: { members: Member[]; meId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "STAFF" as StaffRole });
  const [created, setCreated] = useState<string | null>(null);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.error ?? "Failed"));
      router.refresh();
    });

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <Card>
        <h2 className="mb-3 font-display text-headline-sm text-text-primary">Accounts</h2>
        {error && <p className="mb-3 rounded-lg bg-chili-subtle p-3 text-body-sm text-chili-neon">{error}</p>}
        <ul className="divide-y divide-border-subtle">
          {members.map((m) => {
            const me = m.user_id === meId;
            return (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-label text-label-lg text-text-primary">
                    {m.name} {me && <Badge>You</Badge>}
                    <Badge tone={m.role === "OWNER" ? "amber" : "muted"}>{m.role}</Badge>
                    {!m.is_active && <Badge tone="chili">Disabled</Badge>}
                  </p>
                  <p className="font-body text-body-sm text-text-secondary">
                    {m.email} · {m.last_login_at ? `last login ${formatDateTime(m.last_login_at)}` : "never logged in"}
                  </p>
                </div>
                {!me && (
                  <div className="flex flex-wrap gap-2">
                    <select
                      className={`${inputCls} w-auto`}
                      value={m.role}
                      disabled={pending}
                      aria-label={`Role for ${m.name}`}
                      onChange={(e) => act(() => updateStaff(m.user_id, { role: e.target.value as StaffRole }))}
                    >
                      <option value="STAFF">Staff</option>
                      <option value="OWNER">Owner</option>
                    </select>
                    <button type="button" disabled={pending} onClick={() => act(() => updateStaff(m.user_id, { is_active: !m.is_active }))} className={btnSecondary}>
                      {m.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        const pw = prompt(`New password for ${m.name} (at least 8 characters):`);
                        if (pw) act(() => resetStaffPassword(m.user_id, pw));
                      }}
                      className={btnSecondary}
                    >
                      <Icon name="lock" size={16} /> Reset password
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-1 font-display text-headline-sm text-text-primary">Add a staff account</h2>
        <p className="mb-4 font-body text-body-sm text-text-secondary">
          <b>Staff</b> can see and update orders and mark items sold out. <b>Owner</b> can change everything.
        </p>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await createStaff(form);
              if (!r.ok) return setError(r.error);
              setError(null);
              setCreated(`${form.name} can now log in at /admin with ${form.email}.`);
              setForm({ name: "", email: "", password: "", role: "STAFF" });
              router.refresh();
            });
          }}
        >
          <Field label="Name">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={60} />
          </Field>
          <Field label="Email (used to log in)">
            <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="off" />
          </Field>
          <Field label="Password" hint="At least 8 characters. Share it with them privately.">
            <input className={inputCls} type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="Role">
            <select className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
              <option value="STAFF">Staff</option>
              <option value="OWNER">Owner</option>
            </select>
          </Field>
          {created && <p className="font-body text-body-sm text-mint-glow">{created}</p>}
          <button type="submit" disabled={pending} className={btnPrimary}>
            <Icon name="add" size={18} /> {pending ? "Creating…" : "Create account"}
          </button>
        </form>
      </Card>
    </div>
  );
}
