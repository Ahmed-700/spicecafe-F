"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAddOn, saveAddOn, saveAddOnGroup } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import type { AddOnGroup } from "@/lib/types";
import { useUi } from "@/store/cart";
import { SaveButton } from "./SaveButton";
import { Badge, btnPrimary, btnSecondary, Card, Field, inputCls, Switch } from "./ui";

type Opt = { id: string; name: string };

export function AddOnManager({
  groups,
  categories,
  items,
}: {
  groups: AddOnGroup[];
  categories: Opt[];
  items: (Opt & { category: string })[];
}) {
  const [newGroup, setNewGroup] = useState(false);
  const router = useRouter();
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <GroupCard key={g.id} group={g} categories={categories} items={items} />
      ))}
      {newGroup ? (
        <Card>
          <GroupForm categories={categories} items={items} onDone={() => { setNewGroup(false); router.refresh(); }} />
        </Card>
      ) : (
        <div>
          <button type="button" onClick={() => setNewGroup(true)} className={btnPrimary}>
            <Icon name="add_circle" size={20} /> New add-on group
          </button>
        </div>
      )}
    </div>
  );
}

function GroupCard({ group, categories, items }: { group: AddOnGroup; categories: Opt[]; items: (Opt & { category: string })[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const appliesTo = [
    ...categories.filter((c) => group.category_ids.includes(c.id)).map((c) => c.name),
    ...items.filter((i) => group.item_ids.includes(i.id)).map((i) => i.name),
  ];
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 font-display text-headline-sm text-text-primary">
            {group.name} {!group.is_active && <Badge tone="chili">Off</Badge>}
          </h2>
          <p className="font-body text-body-sm text-text-secondary">Applies to: {appliesTo.join(", ") || "nothing yet"}</p>
        </div>
        <button type="button" onClick={() => setEditing(!editing)} className={btnSecondary}>
          <Icon name="tune" size={18} /> {editing ? "Close" : "Group settings"}
        </button>
      </div>
      {editing && (
        <div className="mt-4 border-t border-border-subtle pt-4">
          <GroupForm group={group} categories={categories} items={items} onDone={() => { setEditing(false); router.refresh(); }} />
        </div>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {group.add_ons.map((a) => (
          <AddOnRow key={a.id} groupId={group.id} addOn={a} />
        ))}
      </ul>
      <div className="mt-3">
        {adding ? (
          <AddOnForm groupId={group.id} onDone={() => { setAdding(false); router.refresh(); }} />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-10 items-center gap-1 font-label text-label-md text-primary">
            <Icon name="add" size={18} /> Add an option
          </button>
        )}
      </div>
    </Card>
  );
}

function AddOnRow({ groupId, addOn }: { groupId: string; addOn: AddOnGroup["add_ons"][number] }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  if (editing) return <AddOnForm groupId={groupId} addOn={addOn} onDone={() => { setEditing(false); router.refresh(); }} />;
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-elevated p-3">
      <div>
        <p className="font-label text-label-lg text-text-primary">
          {addOn.name} {!addOn.is_available && <Badge tone="chili">Unavailable</Badge>}
        </p>
        <p className="font-body text-body-sm text-mint-glow">
          {addOn.prices.length
            ? addOn.prices.map((p) => `${p.size_label} +${formatRs(p.price)}`).join(" · ")
            : addOn.price != null
              ? `+${formatRs(addOn.price)}`
              : "No price"}
        </p>
      </div>
      <div className="flex gap-1">
        <button type="button" onClick={() => setEditing(true)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-container-high" aria-label={`Edit ${addOn.name}`}>
          <Icon name="edit" size={18} />
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            useUi.getState().askConfirm({
              title: `Delete “${addOn.name}”?`,
              message: "Customers won't be able to add it any more. This can't be undone.",
              confirmLabel: "Hold to delete",
              cancelLabel: "Keep it",
              hold: true,
              onConfirm: () => start(async () => { await deleteAddOn(addOn.id); router.refresh(); }),
            })
          }
          className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon"
          aria-label={`Delete ${addOn.name}`}
        >
          <Icon name="delete" size={18} />
        </button>
      </div>
    </li>
  );
}

function AddOnForm({ groupId, addOn, onDone }: { groupId: string; addOn?: AddOnGroup["add_ons"][number]; onDone: () => void }) {
  const [name, setName] = useState(addOn?.name ?? "");
  const [mode, setMode] = useState<"flat" | "sized">(addOn?.prices.length ? "sized" : "flat");
  const [flat, setFlat] = useState(addOn?.price != null ? String(addOn.price) : "");
  const [sized, setSized] = useState<{ size_label: string; price: string }[]>(
    addOn?.prices.length
      ? addOn.prices.map((p) => ({ size_label: p.size_label, price: String(p.price) }))
      : [
          { size_label: "Small", price: "" },
          { size_label: "Medium", price: "" },
          { size_label: "Large", price: "" },
          { size_label: "X-Large", price: "" },
        ],
  );
  const [available, setAvailable] = useState(addOn?.is_available ?? true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-3 rounded-lg bg-surface-elevated p-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveAddOn({
            id: addOn?.id,
            group_id: groupId,
            name,
            price: mode === "flat" ? Number(flat || NaN) : null,
            is_available: available,
            prices: mode === "sized" ? sized.filter((s) => s.size_label && s.price !== "").map((s) => ({ size_label: s.size_label, price: Number(s.price) })) : [],
          });
          if (!r.ok) return setError(r.error);
          onDone();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Option name">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
        </Field>
        <Field label="Pricing">
          <select className={inputCls} value={mode} onChange={(e) => setMode(e.target.value as "flat" | "sized")}>
            <option value="flat">Same price for every size</option>
            <option value="sized">Price depends on size</option>
          </select>
        </Field>
      </div>
      {mode === "flat" ? (
        <Field label="Price (Rs)">
          <input className={`${inputCls} w-40`} value={flat} onChange={(e) => setFlat(e.target.value.replace(/\D/g, ""))} inputMode="numeric" required />
        </Field>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {sized.map((s, i) => (
            <div key={i} className="flex flex-col gap-1">
              <input className={inputCls} value={s.size_label} onChange={(e) => setSized(sized.map((x, j) => (j === i ? { ...x, size_label: e.target.value } : x)))} aria-label={`Size ${i + 1} label`} />
              <input className={inputCls} value={s.price} onChange={(e) => setSized(sized.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/\D/g, "") } : x)))} inputMode="numeric" placeholder="Rs" aria-label={`${s.size_label} price`} />
            </div>
          ))}
          <p className="col-span-full font-body text-body-sm text-text-secondary">Size names must match the item&apos;s size labels exactly (e.g. “Large”).</p>
        </div>
      )}
      <Switch checked={available} onChange={setAvailable} label="Available" />
      {error && <p className="text-body-sm text-chili-neon">{error}</p>}
      <div className="flex gap-2">
        <SaveButton pending={pending} label="Save option" />
        <button type="button" onClick={onDone} className={btnSecondary}>Cancel</button>
      </div>
    </form>
  );
}

function GroupForm({
  group,
  categories,
  items,
  onDone,
}: {
  group?: AddOnGroup;
  categories: Opt[];
  items: (Opt & { category: string })[];
  onDone: () => void;
}) {
  const [f, setF] = useState({
    name: group?.name ?? "",
    description: group?.description ?? "",
    max_select: group?.max_select != null ? String(group.max_select) : "",
    is_active: group?.is_active ?? true,
    category_ids: group?.category_ids ?? [],
    item_ids: group?.item_ids ?? [],
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = (k: "category_ids" | "item_ids", id: string) =>
    setF((cur) => ({ ...cur, [k]: cur[k].includes(id) ? cur[k].filter((x) => x !== id) : [...cur[k], id] }));

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await saveAddOnGroup({
            id: group?.id,
            name: f.name,
            description: f.description || null,
            max_select: f.max_select ? Number(f.max_select) : null,
            is_active: f.is_active,
            category_ids: f.category_ids,
            item_ids: f.item_ids,
          });
          if (!r.ok) return setError(r.error);
          onDone();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Group name">
          <input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required maxLength={60} />
        </Field>
        <Field label="Max choices (empty = no limit)">
          <input className={inputCls} value={f.max_select} onChange={(e) => setF({ ...f, max_select: e.target.value.replace(/\D/g, "") })} inputMode="numeric" />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 font-label text-label-md text-text-secondary">Applies to whole categories</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-3 font-label text-label-md ring-1 ${f.category_ids.includes(c.id) ? "bg-chili-subtle text-text-primary ring-primary-container" : "bg-surface-elevated text-text-secondary ring-border-subtle"}`}>
              <input type="checkbox" className="accent-[#ff544e]" checked={f.category_ids.includes(c.id)} onChange={() => toggle("category_ids", c.id)} />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
      <details>
        <summary className="cursor-pointer font-label text-label-md text-text-secondary">…or to single items ({f.item_ids.length} chosen)</summary>
        <div className="mt-2 flex max-h-60 flex-wrap gap-2 overflow-y-auto">
          {items.map((i) => (
            <label key={i.id} className={`flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-3 font-label text-label-md ring-1 ${f.item_ids.includes(i.id) ? "bg-chili-subtle text-text-primary ring-primary-container" : "bg-surface-elevated text-text-secondary ring-border-subtle"}`}>
              <input type="checkbox" className="accent-[#ff544e]" checked={f.item_ids.includes(i.id)} onChange={() => toggle("item_ids", i.id)} />
              {i.name}
            </label>
          ))}
        </div>
      </details>
      <Switch checked={f.is_active} onChange={(v) => setF({ ...f, is_active: v })} label="Group switched on" />
      {error && <p className="text-body-sm text-chili-neon">{error}</p>}
      <div className="flex gap-2">
        <SaveButton pending={pending} label="Save group" />
        <button type="button" onClick={onDone} className={btnSecondary}>Cancel</button>
      </div>
    </form>
  );
}
