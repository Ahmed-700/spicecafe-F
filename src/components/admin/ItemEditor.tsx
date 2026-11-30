"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveItem, type ItemInput } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { formatRs } from "@/lib/format";
import type { Category, MenuItem } from "@/lib/types";
import { DealBuilder, type PickedLine, pickedLineText, pickedTotal } from "./DealBuilder";
import { DealHours, dealHoursFrom, type DealHoursValue } from "./DealHours";
import { ImageUploader } from "./ImageUploader";
import { btnPrimary, btnSecondary, Card, Field, inputCls, Switch } from "./ui";

type VariantRow = { key: string; id?: string; label: string; price: string; dine: string; is_available: boolean };

let keySeq = 0;
const newKey = () => `v${++keySeq}`;

export function ItemEditor({
  item,
  categories,
  menu,
  defaultCategoryId,
  defaultType = "ITEM",
}: {
  item: MenuItem | null;
  categories: Pick<Category, "id" | "name">[];
  /** full menu, for picking items into a deal */
  menu: Category[];
  defaultCategoryId?: string;
  defaultType?: "ITEM" | "DEAL";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [f, setF] = useState({
    category_id: item?.category_id ?? defaultCategoryId ?? categories[0]?.id ?? "",
    type: item?.type ?? defaultType,
    name: item?.name ?? "",
    section: item?.section ?? "",
    tagline: item?.tagline ?? "",
    description: item?.description ?? "",
    includes: (item?.includes ?? []).join("\n"),
    serving_note: item?.serving_note ?? "",
    is_spicy: item?.is_spicy ?? false,
    is_new: item?.is_new ?? false,
    is_featured: item?.is_featured ?? false,
    is_available: item?.is_available ?? true,
  });
  const [variants, setVariants] = useState<VariantRow[]>(
    item?.variants.map((v) => ({
      key: newKey(),
      id: v.id,
      label: v.label,
      price: String(v.price),
      dine: v.price_dine_in == null ? "" : String(v.price_dine_in),
      is_available: v.is_available,
    })) ?? [{ key: newKey(), label: defaultType === "DEAL" ? "Deal" : "Regular", price: "", dine: "", is_available: true }],
  );

  // deal hours (All day, or e.g. 12 PM – 4 PM)
  const [hours, setHours] = useState<DealHoursValue>(() => dealHoursFrom(item));
  const [hoursNote, setHoursNote] = useState<string | null>(null);
  const happyHour = menu.find((c) => c.slug === "happy-hour-deals");
  function changeHours(next: DealHoursValue) {
    setSaved(false);
    // first time a deal gets hours: file it under "Happy Hour Deals" (the owner can change it back)
    if (next.timed && !hours.timed && happyHour && f.category_id !== happyHour.id) {
      setF((cur) => ({ ...cur, category_id: happyHour.id }));
      setHoursNote(`Moved to “${happyHour.name}” so it shows in that section. You can change the category above.`);
    }
    setHours(next);
  }

  // deal builder: menu items picked into the deal (the "includes" box keeps the rest)
  const [picked, setPicked] = useState<PickedLine[]>([]);
  const isDeal = f.type === "DEAL";
  const singleDealPrice = isDeal && variants.length === 1;
  const normalPrice = pickedTotal(picked);
  const dealPrice = Number(variants[0]?.price || 0);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setSaved(false);
    setF((cur) => ({ ...cur, [k]: v }));
  };
  const setVar = (key: string, patch: Partial<VariantRow>) => {
    setSaved(false);
    setVariants((cur) => cur.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: ItemInput = {
      id: item?.id,
      category_id: f.category_id,
      type: f.type,
      name: f.name,
      section: f.section || null,
      tagline: f.tagline || null,
      description: f.description || null,
      includes: [
        ...(isDeal ? picked.map(pickedLineText) : []),
        ...f.includes.split("\n").map((s) => s.trim()).filter(Boolean),
      ],
      serving_note: f.serving_note || null,
      is_spicy: f.is_spicy,
      is_new: f.is_new,
      is_featured: f.is_featured,
      is_available: f.is_available,
      available_from: isDeal && hours.timed ? hours.from : null,
      available_until: isDeal && hours.timed ? hours.until : null,
      available_days: isDeal && hours.timed && hours.days.length < 7 ? hours.days : null,
      variants: variants.map((v) => ({
        id: v.id,
        label: v.label,
        price: v.price === "" ? NaN : Number(v.price),
        price_dine_in: v.dine === "" ? null : Number(v.dine),
        is_available: v.is_available,
      })),
    };
    if (input.variants.some((v) => Number.isNaN(v.price))) return setError(isDeal ? "Enter the deal price." : "Every size needs a price.");
    if (isDeal && input.includes.length === 0) return setError("Add at least one thing to the deal.");
    if (isDeal && hours.timed && (!hours.from || !hours.until)) return setError("Set the deal's start and end time, or choose All day.");
    if (isDeal && hours.timed && hours.from === hours.until) return setError("The deal's start and end time can't be the same.");
    start(async () => {
      const res = await saveItem(input);
      if (!res.ok) return setError(res.error);
      setError(null);
      setSaved(true);
      // picked items are now saved as "includes" lines
      setPicked([]);
      setF((cur) => ({ ...cur, includes: input.includes.join("\n") }));
      if (!item && res.data) router.replace(`/admin/menu/${res.data.id}?created=1`);
      else router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="mb-4 font-display text-headline-sm text-text-primary">Details</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name">
              <input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={80} />
            </Field>
            <Field label="Category">
              <select className={inputCls} value={f.category_id} onChange={(e) => set("category_id", e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Type">
              <select className={inputCls} value={f.type} onChange={(e) => set("type", e.target.value as "ITEM" | "DEAL")}>
                <option value="ITEM">Menu item</option>
                <option value="DEAL">Deal / bundle</option>
              </select>
            </Field>
            {!isDeal && (
              <Field label="Sub-heading (optional)" hint='Groups items inside a category, e.g. "Curated Wings Selection".'>
                <input className={inputCls} value={f.section} onChange={(e) => set("section", e.target.value)} maxLength={60} />
              </Field>
            )}
            <Field label="Tagline (optional)" hint='Short line under the name, e.g. "Herb-Crusted Delight".'>
              <input className={inputCls} value={f.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={80} />
            </Field>
            {!isDeal && (
              <Field label="Serving note (optional)" hint='e.g. "4 pcs + dip sauce".'>
                <input className={inputCls} value={f.serving_note} onChange={(e) => set("serving_note", e.target.value)} maxLength={80} />
              </Field>
            )}
            <Field label="Description (optional)" className="md:col-span-2">
              <textarea className={inputCls} rows={3} value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={600} />
            </Field>
            {!isDeal && (
              <Field label="What's included (optional, one per line)" hint="Shown as bullet points, e.g. for platters." className="md:col-span-2">
                <textarea
                  className={inputCls}
                  rows={3}
                  value={f.includes}
                  onChange={(e) => set("includes", e.target.value)}
                  placeholder={"4 spin rolls\n5 oven-baked wings\nRegular fries"}
                />
              </Field>
            )}
          </div>
        </Card>

        {isDeal && (
          <Card>
            <h2 className="mb-1 font-display text-headline-sm text-text-primary">What&apos;s in this deal</h2>
            <p className="mb-4 font-body text-body-sm text-text-secondary">
              Customers see these as a list under the deal. Pick menu items below, and add drinks or anything else in the last box.
            </p>
            <DealBuilder
              menu={menu}
              picked={picked}
              onPickedChange={(next) => {
                setSaved(false);
                setPicked(next);
              }}
              extras={f.includes}
              onExtrasChange={(v) => set("includes", v)}
            />
          </Card>
        )}

        {isDeal && (
          <Card>
            <h2 className="mb-1 font-display text-headline-sm text-text-primary">When is this deal available?</h2>
            <p className="mb-4 font-body text-body-sm text-text-secondary">Pakistan time. Leave it on All day for a normal deal.</p>
            <DealHours value={hours} onChange={changeHours} note={hoursNote} />
          </Card>
        )}

        {singleDealPrice && (
          <Card>
            <h2 className="mb-4 font-display text-headline-sm text-text-primary">Deal price</h2>
            <div className="flex flex-wrap items-end gap-4">
              <Field label="Price customers pay (Rs)" className="w-48">
                <input
                  className={inputCls}
                  value={variants[0].price}
                  onChange={(e) => setVar(variants[0].key, { price: e.target.value.replace(/\D/g, "") })}
                  inputMode="numeric"
                  required
                  placeholder="e.g. 1000"
                />
              </Field>
              {normalPrice > 0 && (
                <div className="pb-2 font-body text-body-md">
                  <p className="text-text-secondary">
                    Picked items normally cost <b className="text-text-primary">{formatRs(normalPrice)}</b>
                  </p>
                  {dealPrice > 0 && dealPrice < normalPrice && <p className="text-mint-glow">Customers save {formatRs(normalPrice - dealPrice)}</p>}
                  {dealPrice > 0 && dealPrice >= normalPrice && (
                    <p className="text-amber-flame">The deal price is not lower than buying the items separately.</p>
                  )}
                </div>
              )}
            </div>
            <div className="mt-3">
              <Switch checked={variants[0].is_available} onChange={(x) => setVar(variants[0].key, { is_available: x })} label="Available" />
            </div>
          </Card>
        )}

        {!singleDealPrice && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-headline-sm text-text-primary">Sizes & prices (Rs)</h2>
            <button
              type="button"
              onClick={() => setVariants((cur) => [...cur, { key: newKey(), label: "", price: "", dine: "", is_available: true }])}
              className={btnSecondary}
            >
              <Icon name="add" size={18} /> Add size
            </button>
          </div>
          <p className="mb-3 font-body text-body-sm text-text-secondary">
            One row for single-price items (label “Regular”). For pizzas use Small / Medium / Large / X-Large so extra toppings price correctly.
            “Dine-in price” is only needed when dine-in costs differ (like the Student Burger).
          </p>
          <div className="flex flex-col gap-2">
            {variants.map((v, i) => (
              <div key={v.key} className="grid grid-cols-2 items-end gap-2 rounded-lg bg-surface-elevated p-2 sm:grid-cols-[1.2fr_1fr_1fr_auto_auto]">
                <Field label={`Size ${i + 1}`}>
                  <input className={inputCls} value={v.label} onChange={(e) => setVar(v.key, { label: e.target.value })} placeholder="e.g. Large" required maxLength={40} />
                </Field>
                <Field label="Price">
                  <input className={inputCls} value={v.price} onChange={(e) => setVar(v.key, { price: e.target.value.replace(/\D/g, "") })} inputMode="numeric" required placeholder="0" />
                </Field>
                <Field label="Dine-in price">
                  <input className={inputCls} value={v.dine} onChange={(e) => setVar(v.key, { dine: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="same" />
                </Field>
                <div className="pb-2">
                  <Switch checked={v.is_available} onChange={(x) => setVar(v.key, { is_available: x })} label="Available" />
                </div>
                <button
                  type="button"
                  disabled={variants.length === 1}
                  onClick={() => setVariants((cur) => cur.filter((x) => x.key !== v.key))}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon disabled:opacity-30"
                  aria-label={`Remove size ${v.label || i + 1}`}
                >
                  <Icon name="delete" size={18} />
                </button>
              </div>
            ))}
          </div>
        </Card>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="mb-4 font-display text-headline-sm text-text-primary">Show on website</h2>
          <div className="flex flex-col gap-3">
            <Switch checked={f.is_available} onChange={(v) => set("is_available", v)} label="Available (off = sold out)" />
            <Switch checked={f.is_spicy} onChange={(v) => set("is_spicy", v)} label="🌶️ Spicy tag" />
            <Switch checked={f.is_new} onChange={(v) => set("is_new", v)} label="“New” badge" />
            <Switch checked={f.is_featured} onChange={(v) => set("is_featured", v)} label="Featured on home page" />
          </div>
        </Card>
        <Card>
          {item ? (
            <ImageUploader target="item" id={item.id} current={item.image_url} />
          ) : (
            <p className="font-body text-body-md text-text-secondary">
              <Icon name="image" size={18} className="mr-1 inline" /> Save the item first, then you can upload a photo.
            </p>
          )}
        </Card>
        <div className="sticky bottom-3 flex flex-col gap-2 rounded-xl bg-surface-card/95 p-3 ring-1 ring-border-subtle backdrop-blur">
          {error && <p role="alert" className="font-body text-body-sm text-chili-neon">{error}</p>}
          {saved && !error && <p className="font-body text-body-sm text-mint-glow">Saved. The website is updated.</p>}
          <button type="submit" disabled={pending} className={btnPrimary}>
            <Icon name="check" size={18} /> {pending ? "Saving…" : item ? "Save changes" : isDeal ? "Create deal" : "Create item"}
          </button>
        </div>
      </div>
    </form>
  );
}
