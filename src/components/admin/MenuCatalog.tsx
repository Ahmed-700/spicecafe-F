"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteItem, duplicateItem, moveRow, setItemAvailable, setVariantAvailable } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { categoryIcon } from "@/lib/category-icons";
import { dealWindow, describeWindow } from "@/lib/deal-time";
import { formatRs } from "@/lib/format";
import type { Category, MenuItem, StaffRole } from "@/lib/types";
import { useUi } from "@/store/cart";
import { Badge, inputCls, Switch } from "./ui";

export function MenuCatalog({
  categories,
  role,
  type,
}: {
  categories: Category[];
  role: StaffRole;
  /** limit to deals (/admin/deals) */
  type?: "DEAL";
}) {
  const router = useRouter();
  const isOwner = role === "OWNER";
  const [catId, setCatId] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [spicyOnly, setSpicyOnly] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const scoped = useMemo(
    () =>
      categories
        .map((c) => ({ ...c, items: type ? c.items.filter((i) => i.type === type) : c.items }))
        .filter((c) => c.items.length > 0 || (!type && isOwner)),
    [categories, type, isOwner],
  );
  const total = scoped.reduce((n, c) => n + c.items.length, 0);
  const q = query.trim().toLowerCase();
  const visible = scoped
    .filter((c) => catId === "all" || c.id === catId)
    .map((c) => ({
      ...c,
      items: c.items.filter(
        (i) =>
          (!q || i.name.toLowerCase().includes(q)) &&
          (!soldOutOnly || !i.is_available || i.variants.some((v) => !v.is_available)) &&
          (!spicyOnly || i.is_spicy),
      ),
    }))
    .filter((c) => c.items.length > 0 || (!q && !soldOutOnly && !spicyOnly));

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Failed");
      else setError(null);
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl bg-surface-card p-3 ring-1 ring-border-subtle">
        <div className="no-scrollbar flex gap-1 overflow-x-auto" role="tablist" aria-label="Categories">
          <TabButton on={catId === "all"} onClick={() => setCatId("all")} label="All items" count={total} />
          {scoped.map((c) => (
            <TabButton key={c.id} on={catId === c.id} onClick={() => setCatId(c.id)} label={c.name} count={c.items.length} muted={!c.is_active} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by name…" className={`${inputCls} w-60 pl-9`} aria-label="Filter by name" />
          </div>
          <Switch checked={soldOutOnly} onChange={setSoldOutOnly} label="Sold out only" />
          <Switch checked={spicyOnly} onChange={setSpicyOnly} label="🌶️ Spicy only" />
          {pending && <span className="font-label text-label-md text-text-secondary">Saving…</span>}
        </div>
      </div>

      {error && <p className="rounded-lg bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">{error}</p>}
      {!isOwner && (
        <p className="rounded-lg bg-surface-card p-3 font-body text-body-sm text-text-secondary ring-1 ring-border-subtle">
          Staff can mark items and sizes as sold out. Only the owner can change prices and details.
        </p>
      )}

      {visible.map((c) => (
        <section key={c.id} className="overflow-hidden rounded-xl bg-surface-card ring-1 ring-border-subtle">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-container px-4 py-3">
            <h2 className="flex items-center gap-2 font-display text-headline-sm text-text-primary">
              {c.name}
              <Badge>{c.items.length}</Badge>
              {!c.is_active && <Badge tone="chili">Hidden from customers</Badge>}
            </h2>
            {isOwner && (
              <Link href={`/admin/menu/new?category=${c.id}${type ? "&type=DEAL" : ""}`} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 font-label text-label-md text-primary hover:bg-surface-elevated">
                <Icon name="add" size={18} /> Add to {c.name}
              </Link>
            )}
          </header>
          <ul className="divide-y divide-border-subtle">
            {c.items.map((item, idx) => (
              <ItemRow
                key={item.id}
                item={item}
                categorySlug={c.slug}
                isOwner={isOwner}
                first={idx === 0}
                last={idx === c.items.length - 1}
                onToggle={(v) => act(() => setItemAvailable(item.id, v))}
                onToggleVariant={(id, v) => act(() => setVariantAvailable(id, v))}
                onMove={(dir) => act(() => moveRow("menu_items", item.id, dir))}
                onDuplicate={() =>
                  act(async () => {
                    const r = await duplicateItem(item.id);
                    if (r.ok && r.data) router.push(`/admin/menu/${r.data.id}`);
                    return r;
                  })
                }
                onDelete={() =>
                  useUi.getState().askConfirm({
                    title: `Delete “${item.name}” permanently?`,
                    message: "Past orders keep their copy. Tip: mark it sold out instead if it's coming back.",
                    confirmLabel: "Hold to delete",
                    cancelLabel: "Keep it",
                    hold: true,
                    onConfirm: () => act(() => deleteItem(item.id)),
                  })
                }
              />
            ))}
            {c.items.length === 0 && <li className="px-4 py-6 font-body text-body-md text-text-secondary">No items yet.</li>}
          </ul>
        </section>
      ))}
    </div>
  );
}

function TabButton({ on, onClick, label, count, muted }: { on: boolean; onClick: () => void; label: string; count: number; muted?: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 font-label text-label-md ${
        on ? "bg-surface-elevated text-text-primary ring-1 ring-border-interactive" : muted ? "text-text-secondary" : "text-text-secondary hover:text-text-primary"
      }`}
    >
      {label} <span className="rounded bg-surface-container-high px-1.5 text-label-sm">{count}</span>
    </button>
  );
}

function ItemRow({
  item,
  categorySlug,
  isOwner,
  first,
  last,
  onToggle,
  onToggleVariant,
  onMove,
  onDuplicate,
  onDelete,
}: {
  item: MenuItem;
  categorySlug: string;
  isOwner: boolean;
  first: boolean;
  last: boolean;
  onToggle: (v: boolean) => void;
  onToggleVariant: (id: string, v: boolean) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <li className={`grid gap-3 px-4 py-3 md:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_auto] md:items-center ${item.is_available ? "" : "bg-chili-subtle/40"}`}>
      <div className="flex min-w-0 items-center gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-elevated">
          {item.image_url ? (
            <Image src={item.image_url} alt="" fill sizes="56px" className="object-cover" />
          ) : (
            <div className="food-placeholder absolute inset-0 flex items-center justify-center">
              <Icon name={categoryIcon(categorySlug)} size={24} className="text-placeholder-icon" />
            </div>
          )}
        </div>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 font-display text-body-lg font-semibold text-text-primary">
            {item.name}
            {item.is_spicy && <span aria-label="spicy">🌶️</span>}
            {item.is_new && <Badge tone="mint">NEW</Badge>}
            {item.is_featured && <Badge tone="amber">Featured</Badge>}
            {item.type === "DEAL" && <Badge tone="amber">Deal</Badge>}
            {dealWindow(item) && (
              <Badge tone="mint">
                <Icon name="schedule" size={13} /> {describeWindow(dealWindow(item)!)}
              </Badge>
            )}
          </p>
          <p className="truncate font-body text-body-sm text-text-secondary">
            {item.tagline || item.description || (item.includes.length ? item.includes.join(" · ") : "—")}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {item.variants.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => onToggleVariant(v.id, !v.is_available)}
            title={v.is_available ? "Tap to mark this size sold out" : "Tap to make this size available"}
            className={`rounded-md px-2 py-1 text-left font-label text-label-sm ring-1 ${
              v.is_available ? "bg-surface-elevated text-text-secondary ring-border-subtle" : "bg-chili-subtle text-chili-neon ring-chili-neon/30 line-through"
            }`}
          >
            <span className="block">{v.label}</span>
            <span className={`block font-display text-body-md ${v.is_available ? "text-mint-glow" : ""}`}>
              {formatRs(v.price)}
              {v.price_dine_in != null && <span className="text-body-sm text-text-secondary"> · dine-in {formatRs(v.price_dine_in)}</span>}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1 md:justify-end">
        <Switch checked={item.is_available} onChange={onToggle} label={item.is_available ? "In stock" : "Sold out"} />
        {isOwner && (
          <>
            <Link href={`/admin/menu/${item.id}`} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated hover:text-text-primary" aria-label={`Edit ${item.name}`} title="Edit">
              <Icon name="edit" size={20} />
            </Link>
            <button type="button" onClick={() => onMove(-1)} disabled={first} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label="Move up" title="Move up">
              <Icon name="arrow_upward" size={18} />
            </button>
            <button type="button" onClick={() => onMove(1)} disabled={last} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated disabled:opacity-30" aria-label="Move down" title="Move down">
              <Icon name="arrow_downward" size={18} />
            </button>
            <button type="button" onClick={onDuplicate} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-elevated" aria-label={`Duplicate ${item.name}`} title="Duplicate">
              <Icon name="content_copy" size={18} />
            </button>
            <button type="button" onClick={onDelete} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon" aria-label={`Delete ${item.name}`} title="Delete">
              <Icon name="delete" size={18} />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
