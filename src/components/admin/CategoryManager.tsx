"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCategory, moveRow, saveCategory } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import type { Category } from "@/lib/types";
import { useUi } from "@/store/cart";
import { ImageUploader } from "./ImageUploader";
import { Badge, btnDanger, btnPrimary, btnSecondary, Card, Field, inputCls, Switch } from "./ui";

/** Built-in sections that can't be deleted (timed deals go to Happy Hour Deals). Same list as deleteCategory. */
const PROTECTED = new Set(["happy-hour-deals"]);

type Row = Pick<Category, "id" | "name" | "slug" | "subtitle" | "description" | "image_url" | "is_active"> & { count: number };

export function CategoryManager({ categories }: { categories: Row[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // a message shown under one category row, e.g. why it can't be deleted
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);

  const hide = (c: Row) =>
    start(async () => {
      const r = await saveCategory({ id: c.id, name: c.name, subtitle: c.subtitle, description: c.description, is_active: false });
      setNotice({ id: c.id, text: r.ok ? `“${c.name}” is now hidden from the website.` : r.error });
      router.refresh();
    });

  function askDelete(c: Row) {
    setNotice(null);
    const { askConfirm } = useUi.getState();
    const blocked = PROTECTED.has(c.slug)
      ? `“${c.name}” is a built-in section used for timed deals, so it can't be deleted.`
      : c.count > 0
        ? `“${c.name}” still has ${c.count} item${c.count === 1 ? "" : "s"}. Move ${c.count === 1 ? "it" : "them"} to another category (Menu Items → Edit → Category) or delete ${c.count === 1 ? "it" : "them"} first.`
        : null;
    if (blocked) {
      // can't delete: offer to hide it instead (or just explain if it's already hidden)
      if (!c.is_active) return setNotice({ id: c.id, text: `${blocked} It is already hidden from the website.` });
      return askConfirm({
        title: `Can't delete “${c.name}”`,
        message: `${blocked} You can hide it from the website instead.`,
        confirmLabel: "Hide it",
        cancelLabel: "Cancel",
        onConfirm: () => hide(c),
      });
    }
    askConfirm({
      title: `Delete “${c.name}”?`,
      message: "This category is empty. It will be removed from the menu for good, with its photo. This can't be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Keep it",
      onConfirm: () =>
        start(async () => {
          const r = await deleteCategory(c.id);
          if (!r.ok) return setNotice({ id: c.id, text: r.error });
          if (open === c.id) setOpen(null);
          router.refresh();
        }),
    });
  }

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
              <div className="min-w-[11rem] flex-1">
                <p className="flex flex-wrap items-center gap-2 font-display text-body-lg font-semibold text-text-primary">
                  {c.name} <Badge>{c.count} items</Badge>
                  {!c.is_active && <Badge tone="chili">Hidden</Badge>}
                  {!c.image_url && <Badge tone="amber">No photo</Badge>}
                </p>
                {c.subtitle && <p className="font-body text-body-sm text-text-secondary">{c.subtitle}</p>}
              </div>
              <div className="ml-auto flex gap-1">
                <button type="button" disabled={i === 0 || pending} onClick={() => move(c.id, -1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label={`Move ${c.name} up`}>
                  <Icon name="arrow_upward" size={18} />
                </button>
                <button type="button" disabled={i === categories.length - 1 || pending} onClick={() => move(c.id, 1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label={`Move ${c.name} down`}>
                  <Icon name="arrow_downward" size={18} />
                </button>
                <button type="button" onClick={() => setOpen(open === c.id ? null : c.id)} className={btnSecondary} aria-expanded={open === c.id}>
                  <Icon name="edit" size={18} /> {open === c.id ? "Close" : "Edit"}
                </button>
                <button type="button" disabled={pending} onClick={() => askDelete(c)} className={`${btnDanger} px-3`} aria-label={`Delete ${c.name}`}>
                  <Icon name="delete" size={18} /> <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
            {notice?.id === c.id && (
              <p role="status" className="mx-3 mb-3 flex items-start gap-2 rounded-lg bg-surface-container p-3 font-body text-body-sm text-text-secondary">
                <Icon name="info" size={18} className="mt-0.5 shrink-0" /> {notice.text}
              </p>
            )}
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
