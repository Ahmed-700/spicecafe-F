"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moveRow, saveCategory } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { Category } from "@/lib/types";
import { ImageUploader } from "./ImageUploader";
import { Badge, btnPrimary, btnSecondary, Card, Field, inputCls, Switch } from "./ui";

type Row = Pick<Category, "id" | "name" | "slug" | "subtitle" | "description" | "image_url" | "is_active"> & { count: number };

export function CategoryManager({ categories }: { categories: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const move = (id: string, dir: -1 | 1) =>
    start(async () => {
      const r = await moveRow("categories", id, dir);
      if (!r.ok) setError(r.error);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="rounded-lg bg-chili-subtle p-3 text-body-sm text-chili-neon">{error}</p>}
      <div>
        {adding ? (
          <Card>
            <CategoryForm onDone={() => { setAdding(false); router.refresh(); }} />
          </Card>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className={btnPrimary}>
            <Icon name="add_circle" size={20} /> Add category
          </button>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {categories.map((c, i) => (
          <li key={c.id} className="rounded-xl bg-surface-card ring-1 ring-border-subtle">
            <div className="flex flex-wrap items-center gap-3 p-3">
              <span className="w-6 text-center font-display text-body-lg text-text-secondary">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-display text-body-lg font-semibold text-text-primary">
                  {c.name} <Badge>{c.count} items</Badge>
                  {!c.is_active && <Badge tone="chili">Hidden</Badge>}
                  {!c.image_url && <Badge tone="amber">No photo</Badge>}
                </p>
                {c.subtitle && <p className="font-body text-body-sm text-text-secondary">{c.subtitle}</p>}
              </div>
              <div className="flex gap-1">
                <button type="button" disabled={i === 0 || pending} onClick={() => move(c.id, -1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label={`Move ${c.name} up`}>
                  <Icon name="arrow_upward" size={18} />
                </button>
                <button type="button" disabled={i === categories.length - 1 || pending} onClick={() => move(c.id, 1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label={`Move ${c.name} down`}>
                  <Icon name="arrow_downward" size={18} />
                </button>
                <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} className={btnSecondary} aria-expanded={open === c.id}>
                  <Icon name="edit" size={18} /> {open === c.id ? "Close" : "Edit"}
                </button>
              </div>
            </div>
            {open === c.id && (
              <div className="grid gap-4 border-t border-border-subtle p-4 lg:grid-cols-[1fr_340px]">
                <CategoryForm category={c} onDone={() => { setOpen(null); router.refresh(); }} />
                <ImageUploader target="category" id={c.id} current={c.image_url} label="Category photo" aspect="aspect-square" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function CategoryForm({ category, onDone }: { category?: Row; onDone: () => void }) {
  const [f, setF] = useState({
    name: category?.name ?? "",
    subtitle: category?.subtitle ?? "",
    description: category?.description ?? "",
    is_active: category?.is_active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveCategory({ id: category?.id, ...f, subtitle: f.subtitle || null, description: f.description || null });
          if (!r.ok) return setError(r.error);
          onDone();
        });
      }}
    >
      <Field label="Name">
        <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={60} />
      </Field>
      <Field label="Subtitle (optional)" hint='e.g. "Premium Appetizers Collection"'>
        <input className={inputCls} value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} maxLength={80} />
      </Field>
      <Field label="Description (optional)">
        <textarea className={inputCls} rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={600} />
      </Field>
      <Switch checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} label="Show on website" />
      {error && <p className="text-body-sm text-chili-neon">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onDone} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}
