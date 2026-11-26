"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettings, type SettingsInput } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { DAYS, DAY_LABEL, type DayKey } from "@/lib/hours";
import type { Settings } from "@/lib/types";
import { ImageUploader } from "./ImageUploader";
import { btnPrimary, Card, Field, inputCls, Switch } from "./ui";

const numOrNull = (s: string) => (s.trim() === "" ? null : Number(s));

export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [f, setF] = useState({
    cafe_name: settings.cafe_name,
    tagline: settings.tagline ?? "",
    address: settings.address ?? "",
    phones: settings.phones.join(", "),
    whatsapp_number: settings.whatsapp_number ?? "",
    email: settings.email ?? "",
    facebook: settings.social_links.facebook ?? "",
    instagram: settings.social_links.instagram ?? "",
    x: settings.social_links.x ?? "",
    tiktok: settings.social_links.tiktok ?? "",
    is_accepting_orders: settings.is_accepting_orders,
    closed_message: settings.closed_message ?? "",
    delivery_fee: String(settings.delivery_fee),
    free_delivery_above: settings.free_delivery_above == null ? "" : String(settings.free_delivery_above),
    minimum_order: String(settings.minimum_order),
    prep_minutes: settings.prep_minutes == null ? "" : String(settings.prep_minutes),
    delivery_minutes: settings.delivery_minutes == null ? "" : String(settings.delivery_minutes),
    delivery_areas: settings.delivery_areas ?? "",
    map_embed_url: settings.map_embed_url ?? "",
    announcement: settings.announcement ?? "",
  });
  const [hoursOn, setHoursOn] = useState(Object.keys(settings.opening_hours).length > 0);
  const [hours, setHours] = useState<Record<DayKey, { open: string; close: string; closed: boolean }>>(() =>
    Object.fromEntries(
      DAYS.map((d) => {
        const h = settings.opening_hours[d];
        return [d, { open: h?.open ?? "12:00", close: h?.close ?? "23:59", closed: Object.keys(settings.opening_hours).length > 0 && !h }];
      }),
    ) as Record<DayKey, { open: string; close: string; closed: boolean }>,
  );

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const digits = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: SettingsInput = {
      cafe_name: f.cafe_name,
      tagline: f.tagline || null,
      address: f.address || null,
      phones: f.phones.split(",").map((p) => p.trim()).filter(Boolean),
      whatsapp_number: f.whatsapp_number.replace(/\D/g, "") || null,
      email: f.email,
      social_links: { facebook: f.facebook, instagram: f.instagram, x: f.x, tiktok: f.tiktok },
      opening_hours: hoursOn
        ? Object.fromEntries(DAYS.map((d) => [d, hours[d].closed ? null : { open: hours[d].open.slice(0, 5), close: hours[d].close.slice(0, 5) }]))
        : {},
      is_accepting_orders: f.is_accepting_orders,
      closed_message: f.closed_message || null,
      delivery_fee: Number(f.delivery_fee || 0),
      free_delivery_above: numOrNull(f.free_delivery_above),
      minimum_order: Number(f.minimum_order || 0),
      prep_minutes: numOrNull(f.prep_minutes),
      delivery_minutes: numOrNull(f.delivery_minutes),
      delivery_areas: f.delivery_areas || null,
      map_embed_url: f.map_embed_url,
      announcement: f.announcement || null,
    };
    start(async () => {
      const r = await saveSettings(input);
      setMsg(r.ok ? { ok: true, text: "Saved. The website is updated." } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 xl:grid-cols-2">
      <Card>
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Ordering</h2>
        <div className="flex flex-col gap-4">
          <Switch checked={f.is_accepting_orders} onChange={(v) => setF({ ...f, is_accepting_orders: v })} label="Taking online orders" />
          <Field label="Message when closed" hint="Shown on the website when ordering is off or outside opening hours.">
            <input className={inputCls} value={f.closed_message} onChange={set("closed_message")} maxLength={200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Delivery fee (Rs)">
              <input className={inputCls} value={f.delivery_fee} onChange={digits("delivery_fee")} inputMode="numeric" />
            </Field>
            <Field label="Free delivery above (Rs)" hint="Empty = never free">
              <input className={inputCls} value={f.free_delivery_above} onChange={digits("free_delivery_above")} inputMode="numeric" />
            </Field>
            <Field label="Minimum order (Rs)">
              <input className={inputCls} value={f.minimum_order} onChange={digits("minimum_order")} inputMode="numeric" />
            </Field>
            <Field label="Prep time (minutes)">
              <input className={inputCls} value={f.prep_minutes} onChange={digits("prep_minutes")} inputMode="numeric" />
            </Field>
            <Field label="Delivery time (minutes)">
              <input className={inputCls} value={f.delivery_minutes} onChange={digits("delivery_minutes")} inputMode="numeric" />
            </Field>
          </div>
          <Field label="Delivery areas" hint="Shown at checkout, e.g. “Abdul Hakim city and nearby villages within 6 km”.">
            <textarea className={inputCls} rows={2} value={f.delivery_areas} onChange={set("delivery_areas")} maxLength={300} />
          </Field>
          <Field label="Announcement bar" hint="Optional strip at the top of the website, e.g. a new deal. Leave empty to hide.">
            <input className={inputCls} value={f.announcement} onChange={set("announcement")} maxLength={160} />
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Opening hours</h2>
        <Switch checked={hoursOn} onChange={setHoursOn} label="Use opening hours (closes online ordering outside these times)" />
        {hoursOn && (
          <div className="mt-4 flex flex-col gap-2">
            {DAYS.map((d) => (
              <div key={d} className="grid grid-cols-[90px_1fr_1fr_auto] items-center gap-2">
                <span className="font-label text-label-md text-text-primary">{DAY_LABEL[d]}</span>
                <input type="time" aria-label={`${DAY_LABEL[d]} opens`} className={inputCls} value={hours[d].open} disabled={hours[d].closed} onChange={(e) => setHours({ ...hours, [d]: { ...hours[d], open: e.target.value } })} />
                <input type="time" aria-label={`${DAY_LABEL[d]} closes`} className={inputCls} value={hours[d].close} disabled={hours[d].closed} onChange={(e) => setHours({ ...hours, [d]: { ...hours[d], close: e.target.value } })} />
                <Switch checked={!hours[d].closed} onChange={(v) => setHours({ ...hours, [d]: { ...hours[d], closed: !v } })} label="Open" />
              </div>
            ))}
            <p className="font-body text-body-sm text-text-secondary">If closing time is earlier than opening time (e.g. 12:00 → 02:00), it means after midnight.</p>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Contact details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cafe name">
            <input className={inputCls} value={f.cafe_name} onChange={set("cafe_name")} required maxLength={60} />
          </Field>
          <Field label="Tagline">
            <input className={inputCls} value={f.tagline} onChange={set("tagline")} maxLength={80} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <input className={inputCls} value={f.address} onChange={set("address")} maxLength={200} />
          </Field>
          <Field label="Phone numbers" hint="Separate with commas, e.g. 0317-0078675, 0349-1919877">
            <input className={inputCls} value={f.phones} onChange={set("phones")} />
          </Field>
          <Field label="WhatsApp number" hint="Country code + number, no + or spaces: 923491919877">
            <input className={inputCls} value={f.whatsapp_number} onChange={digits("whatsapp_number")} inputMode="numeric" />
          </Field>
          <Field label="Email (optional)">
            <input className={inputCls} value={f.email} onChange={set("email")} type="email" />
          </Field>
          <Field label="Google Maps embed link (optional)" hint="Google Maps → Share → Embed a map → copy only the src link.">
            <input className={inputCls} value={f.map_embed_url} onChange={set("map_embed_url")} />
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Social media</h2>
        <p className="mb-3 font-body text-body-sm text-text-secondary">Icons only appear on the website once a link is entered.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Facebook page link">
            <input className={inputCls} value={f.facebook} onChange={set("facebook")} placeholder="https://facebook.com/…" type="url" />
          </Field>
          <Field label="Instagram link">
            <input className={inputCls} value={f.instagram} onChange={set("instagram")} placeholder="https://instagram.com/…" type="url" />
          </Field>
          <Field label="X (Twitter) link">
            <input className={inputCls} value={f.x} onChange={set("x")} placeholder="https://x.com/…" type="url" />
          </Field>
          <Field label="TikTok link">
            <input className={inputCls} value={f.tiktok} onChange={set("tiktok")} placeholder="https://tiktok.com/@…" type="url" />
          </Field>
        </div>
      </Card>

      <Card className="xl:col-span-2">
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Logo & home page photo</h2>
        <p className="mb-4 font-body text-body-sm text-text-secondary">Uploads save immediately. Until you upload, the website shows a placeholder.</p>
        <div className="grid gap-6 md:grid-cols-2">
          <ImageUploader target="logo" current={settings.logo_url} label="Logo" aspect="aspect-[5/2]" hint="PNG with a transparent background works best." />
          <ImageUploader target="hero" current={settings.hero_image_url} label="Home page hero photo" aspect="aspect-[4/3]" hint="A big, appetising food photo. Landscape or square." />
        </div>
      </Card>

      <div className="sticky bottom-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface-card/95 p-3 ring-1 ring-border-subtle backdrop-blur xl:col-span-2">
        <button type="submit" disabled={pending} className={btnPrimary}>
          <Icon name="check" size={18} /> {pending ? "Saving…" : "Save settings"}
        </button>
        {msg && <p role="status" className={`font-body text-body-sm ${msg.ok ? "text-mint-glow" : "text-chili-neon"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
