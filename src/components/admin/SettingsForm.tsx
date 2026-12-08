"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettings, type SettingsInput } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { DAYS, DAY_LABEL, type DayKey } from "@/lib/hours";
import { LOGO_SIZES, LogoMark } from "@/components/site/LogoMark";
import type { LogoSize, Settings } from "@/lib/types";
import { ImageUploader } from "./ImageUploader";
import { btnPrimary, Card, Field, inputCls, Switch } from "./ui";


export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [f, setF] = useState({
    cafe_name: settings.cafe_name,
    tagline: settings.tagline ?? "",
    address: settings.address ?? "",
    postal_code: settings.postal_code ?? "",
    phones: settings.phones.join(", "),
    whatsapp_number: settings.whatsapp_number ?? "",
    email: settings.email ?? "",
    facebook: settings.social_links.facebook ?? "",
    instagram: settings.social_links.instagram ?? "",
    x: settings.social_links.x ?? "",
    tiktok: settings.social_links.tiktok ?? "",
    is_accepting_orders: settings.is_accepting_orders,
    closed_message: settings.closed_message ?? "",
    map_embed_url: settings.map_embed_url ?? "",
    announcement: settings.announcement ?? "",
  });
  const savedLogoSize: LogoSize = settings.logo_size ?? "md";
  const [logoSize, setLogoSize] = useState<LogoSize>(savedLogoSize);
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
      postal_code: f.postal_code.trim() || null,
      phones: f.phones.split(",").map((p) => p.trim()).filter(Boolean),
      whatsapp_number: f.whatsapp_number.replace(/\D/g, "") || null,
      email: f.email,
      social_links: { facebook: f.facebook, instagram: f.instagram, x: f.x, tiktok: f.tiktok },
      opening_hours: hoursOn
        ? Object.fromEntries(DAYS.map((d) => [d, hours[d].closed ? null : { open: hours[d].open.slice(0, 5), close: hours[d].close.slice(0, 5) }]))
        : {},
      is_accepting_orders: f.is_accepting_orders,
      closed_message: f.closed_message || null,
      map_embed_url: f.map_embed_url,
      announcement: f.announcement || null,
      // only sent when changed, so saving still works before database file 07 is run
      ...(logoSize !== savedLogoSize ? { logo_size: logoSize } : {}),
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
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Open / closed</h2>
        <div className="flex flex-col gap-4">
          <Switch checked={f.is_accepting_orders} onChange={(v) => setF({ ...f, is_accepting_orders: v })} label="Show the cafe as open" />
          <Field label="Message when closed" hint="Shown at the top of the website when the cafe is closed or outside opening hours.">
            <input className={inputCls} value={f.closed_message} onChange={set("closed_message")} maxLength={200} />
          </Field>
          <Field label="Announcement bar" hint="Optional strip at the top of the website, e.g. a new deal. Leave empty to hide.">
            <input className={inputCls} value={f.announcement} onChange={set("announcement")} maxLength={160} />
          </Field>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-headline-sm text-text-primary">Opening hours</h2>
        <Switch checked={hoursOn} onChange={setHoursOn} label="Use opening hours (shows Open / Closed on the website automatically)" />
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
          <Field label="Postal code (optional)" hint="Helps Google show the right location. Leave empty if you're not sure.">
            <input className={inputCls} value={f.postal_code} onChange={set("postal_code")} maxLength={12} inputMode="numeric" placeholder="e.g. 58180" />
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
          <Field label="Google Maps embed link (optional)" hint="Google Maps → Share → Embed a map → Copy HTML, then paste it here (the whole code or just the link both work).">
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
        <p className="mb-4 font-body text-body-sm text-text-secondary">
          Photos save as soon as you upload them. Until a photo is uploaded, the website shows a placeholder. Empty space around an uploaded logo is cropped automatically.
        </p>
        <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
          <ImageUploader target="logo" current={settings.logo_url} label="Logo" aspect="aspect-[5/2]" hint="PNG with a transparent background works best." />
          <ImageUploader
            target="logo_dark"
            current={settings.logo_dark_url ?? null}
            label="Logo for dark mode (optional)"
            aspect="aspect-[5/2]"
            hint="A version with light lettering for the dark website. Without it, the normal logo is shown with a thin light outline."
          />
          <ImageUploader target="hero" current={settings.hero_image_url} label="Home page hero photo" aspect="aspect-[4/3]" hint="A big, appetising food photo. Landscape or square." />
        </div>

        <div className="mt-6 border-t border-border-subtle pt-5">
          <span id="logo-size-label" className="font-label text-label-md text-text-secondary">
            Logo size in the website header
          </span>
          <div role="radiogroup" aria-labelledby="logo-size-label" className="mt-2 flex flex-wrap gap-2">
            {LOGO_SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={logoSize === s.id}
                onClick={() => setLogoSize(s.id)}
                className={`min-h-11 rounded-lg px-4 font-label text-label-md ring-1 transition-colors ${
                  logoSize === s.id
                    ? "bg-primary-container text-on-primary-container ring-primary-container"
                    : "bg-surface-elevated text-text-primary ring-border-subtle hover:ring-border-interactive"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {settings.logo_url ? (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {(["light", "dark"] as const).map((mode) => (
                <div key={mode} className="flex flex-col gap-1.5">
                  <span className="font-body text-body-sm text-text-secondary">{mode === "light" ? "Light mode" : "Dark mode"} preview</span>
                  <div
                    className={`flex h-16 items-center justify-between gap-3 rounded-xl px-4 ring-1 ${
                      mode === "light" ? "bg-[#faf7f2] ring-[#e7e1d6]" : "bg-[#111317] ring-[#2a2d33]"
                    }`}
                  >
                    <LogoMark
                      src={settings.logo_url!}
                      darkSrc={settings.logo_dark_url}
                      alt={`${settings.cafe_name} logo preview`}
                      mode={mode}
                      height={LOGO_SIZES.find((s) => s.id === logoSize)!.px}
                    />
                    {/* stand-ins for the header buttons */}
                    <span className="flex shrink-0 gap-2" aria-hidden>
                      {[0, 1, 2].map((i) => (
                        <span key={i} className={`h-9 w-9 rounded-full ${mode === "light" ? "bg-[#ece6dc]" : "bg-[#23262c]"}`} />
                      ))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 font-body text-body-sm text-text-secondary">Upload a logo to see a preview here.</p>
          )}
          <p className="mt-3 font-body text-body-sm text-text-secondary">
            Press <strong>Save settings</strong> to use this size on the website. On phones the logo is shown a little smaller so the buttons still fit.
            {logoSize !== savedLogoSize && <span className="text-primary-container"> Not saved yet.</span>}
          </p>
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
