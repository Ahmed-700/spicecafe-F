"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { saveShowcase } from "@/app/admin/actions";
import { Icon } from "@/components/Icon";
import { autoLabel, HeroShowcase, type ShowcaseSlide } from "@/components/site/HeroShowcase";
import { FoodImage } from "@/components/site/FoodImage";
import { dealWindow, describeWindow } from "@/lib/deal-time";
import { formatRs } from "@/lib/format";
import { normalize } from "@/lib/search";
import type { Category, MenuItem, ShowcaseEffect, ShowcaseRow } from "@/lib/types";
import { btnPrimary, Card, inputCls } from "./ui";

const MAX_SLIDES = 8;
/** How long each photo stays on screen (seconds). */
const SECONDS = [2, 3, 4, 5] as const;
const nearestSeconds = (n: number) => Math.min(5, Math.max(2, Math.round(n)));

const EFFECTS: { id: ShowcaseEffect; label: string; text: string }[] = [
  { id: "fade", label: "Fade", text: "One photo gently fades into the next." },
  { id: "slide", label: "Slide", text: "Photos swipe in from the right." },
  { id: "zoom", label: "Zoom", text: "Each photo zooms in softly." },
];

type Slide = { item_id: string; label: string };

/** Admin: pick the dishes and deals that rotate in the home page hero card. */
export function ShowcaseManager({
  menu,
  rows,
  effect: initialEffect,
  seconds: initialSeconds,
  timeZone,
}: {
  menu: Category[];
  rows: ShowcaseRow[];
  effect: ShowcaseEffect;
  seconds: number;
  timeZone: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [slides, setSlides] = useState<Slide[]>(rows.map((r) => ({ item_id: r.item_id, label: r.label ?? "" })));
  const [effect, setEffect] = useState<ShowcaseEffect>(initialEffect);
  const [seconds, setSeconds] = useState(nearestSeconds(initialSeconds));
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const byId = useMemo(() => {
    const m = new Map<string, { item: MenuItem; category: Category }>();
    for (const c of menu) for (const i of c.items) m.set(i.id, { item: i, category: c });
    return m;
  }, [menu]);

  const change = (fn: () => void) => {
    setSaved(false);
    setError(null);
    fn();
  };
  const add = (id: string) => change(() => setSlides((s) => (s.length >= MAX_SLIDES || s.some((x) => x.item_id === id) ? s : [...s, { item_id: id, label: "" }])));
  const remove = (id: string) => change(() => setSlides((s) => s.filter((x) => x.item_id !== id)));
  const move = (i: number, dir: -1 | 1) =>
    change(() =>
      setSlides((s) => {
        const next = [...s];
        [next[i], next[i + dir]] = [next[i + dir], next[i]];
        return next;
      }),
    );
  const setLabel = (id: string, label: string) => change(() => setSlides((s) => s.map((x) => (x.item_id === id ? { ...x, label } : x))));

  // why a slide would be skipped on the website
  const problem = (item: MenuItem, category: Category) =>
    !category.is_active ? "Its category is hidden, so it's skipped" : !item.is_available || !item.variants.some((v) => v.is_available) ? "Sold out, so it's skipped for now" : null;

  // the slides the website will really show, for the preview
  const preview: ShowcaseSlide[] = slides.flatMap((s) => {
    const f = byId.get(s.item_id);
    if (!f || problem(f.item, f.category)) return [];
    return [{ item: f.item, categorySlug: f.category.slug, label: s.label.trim().toUpperCase() || null }];
  });

  const results = useMemo(() => {
    const q = normalize(query);
    return menu
      .map((c) => ({ c, items: c.items.filter((i) => !q || normalize(`${i.name} ${c.name}`).includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [menu, query]);

  function save() {
    start(async () => {
      const res = await saveShowcase({
        slides: slides.filter((s) => byId.has(s.item_id)).map((s) => ({ item_id: s.item_id, label: s.label.trim() || null })),
        effect,
        seconds,
      });
      if (!res.ok) return setError(res.error);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
      <div className="flex flex-col gap-4">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-headline-sm text-text-primary">Slides</h2>
            <span className="font-label text-label-md text-text-secondary">
              {slides.length} / {MAX_SLIDES}
            </span>
          </div>
          {slides.length === 0 ? (
            <p className="rounded-lg bg-surface-elevated p-3 font-body text-body-sm text-text-secondary">
              No slides yet, so the home page shows the home photo and the newest launch. Add dishes or deals below.
            </p>
          ) : (
            <ol className="flex flex-col gap-2">
              {slides.map((s, i) => {
                const f = byId.get(s.item_id);
                if (!f) return null;
                const { item, category } = f;
                const issue = problem(item, category);
                const w = dealWindow(item);
                return (
                  <li key={s.item_id} className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-elevated p-2">
                    <span className="w-5 text-center font-label text-label-md text-text-secondary">{i + 1}</span>
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                      <FoodImage src={item.image_url} alt={item.name} categorySlug={category.slug} sizes="56px" iconSize={24} />
                    </div>
                    <div className="min-w-40 flex-1">
                      <p className="font-label text-label-lg text-text-primary">{item.name}</p>
                      <p className="font-body text-body-sm text-text-secondary">{category.name}</p>
                      {!item.image_url && (
                        <p className="flex items-center gap-1 font-body text-body-sm text-amber-flame">
                          <Icon name="image" size={14} /> No photo yet: the slide shows the placeholder. Add a photo for the best look.
                        </p>
                      )}
                      {issue && (
                        <p className="flex items-center gap-1 font-body text-body-sm text-chili-neon">
                          <Icon name="warning" size={14} /> {issue}
                        </p>
                      )}
                      {w && (
                        <p className="flex items-center gap-1 font-body text-body-sm text-mint-glow">
                          <Icon name="schedule" size={14} /> {describeWindow(w)}
                        </p>
                      )}
                    </div>
                    <label className="flex w-44 flex-col gap-1">
                      <span className="font-label text-label-sm text-text-secondary">Label (optional)</span>
                      <input
                        className={`${inputCls} uppercase`}
                        value={s.label}
                        maxLength={24}
                        placeholder={autoLabel(item).toUpperCase()}
                        onChange={(e) => setLabel(s.item_id, e.target.value)}
                        aria-label={`Label for ${item.name}`}
                      />
                    </label>
                    <span className="flex items-center gap-0.5">
                      <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-primary hover:bg-surface-container-high disabled:opacity-30" aria-label={`Move ${item.name} up`}>
                        <Icon name="arrow_upward" size={18} />
                      </button>
                      <button type="button" disabled={i === slides.length - 1} onClick={() => move(i, 1)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-primary hover:bg-surface-container-high disabled:opacity-30" aria-label={`Move ${item.name} down`}>
                        <Icon name="arrow_downward" size={18} />
                      </button>
                      <button type="button" onClick={() => remove(s.item_id)} className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon" aria-label={`Remove ${item.name} from the showcase`}>
                        <Icon name="delete" size={18} />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-headline-sm text-text-primary">Add dishes or deals</h2>
          <div className="relative mb-2">
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search, e.g. shawarma pizza, lunch deal"
              aria-label="Search dishes and deals to add to the showcase"
              className={`${inputCls} pl-9`}
            />
          </div>
          <div className="max-h-96 overflow-y-auto">
            {results.length === 0 && <p className="p-2 font-body text-body-sm text-text-secondary">Nothing matches.</p>}
            {results.map(({ c, items }) => (
              <div key={c.id} className="mb-2">
                <p className="px-1 py-1 font-label text-label-sm uppercase text-text-secondary">{c.name}</p>
                <ul className="flex flex-col gap-1">
                  {items.map((i) => {
                    const added = slides.some((s) => s.item_id === i.id);
                    const full = slides.length >= MAX_SLIDES;
                    return (
                      <li key={i.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-surface-elevated">
                        <span className="min-w-0">
                          <span className="block truncate font-body text-body-md text-text-primary">{i.name}</span>
                          <span className="font-body text-body-sm text-text-secondary">
                            {i.type === "DEAL" ? "Deal · " : ""}
                            {formatRs(i.variants[0]?.price ?? 0)}
                            {!i.image_url ? " · no photo" : ""}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={added || full}
                          onClick={() => add(i.id)}
                          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md bg-surface-elevated px-3 font-label text-label-md text-text-primary ring-1 ring-border-subtle hover:bg-chili-subtle disabled:opacity-50"
                          aria-label={added ? `${i.name} is already in the showcase` : `Add ${i.name} to the showcase`}
                        >
                          <Icon name={added ? "check" : "add"} size={16} /> {added ? "Added" : "Add"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          {slides.length >= MAX_SLIDES && <p className="mt-2 font-body text-body-sm text-amber-flame">That&apos;s the maximum of {MAX_SLIDES} slides. Remove one to add another.</p>}
        </Card>
      </div>

      <div className="flex flex-col gap-4 xl:sticky xl:top-4 xl:self-start">
        <Card>
          <h2 className="mb-3 font-display text-headline-sm text-text-primary">Preview</h2>
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-border-subtle">
            {preview.length > 0 ? (
              <HeroShowcase key={`${effect}-${seconds}`} slides={preview} effect={effect} seconds={seconds} timeZone={timeZone} />
            ) : (
              <div className="food-placeholder absolute inset-0 flex items-center justify-center p-6 text-center font-body text-body-md text-text-secondary">
                Add a dish or deal to see the preview.
              </div>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-headline-sm text-text-primary">Animation</h2>
          <div role="radiogroup" aria-label="Animation" className="grid grid-cols-3 gap-2">
            {EFFECTS.map((e) => (
              <button
                key={e.id}
                type="button"
                role="radio"
                aria-checked={effect === e.id}
                onClick={() => change(() => setEffect(e.id))}
                className={`flex min-h-11 flex-col items-center justify-center rounded-lg px-2 py-2 font-label text-label-lg ring-1 ${
                  effect === e.id ? "bg-chili-subtle text-text-primary ring-primary-container" : "bg-surface-elevated text-text-secondary ring-border-subtle"
                }`}
              >
                {e.label}
              </button>
            ))}
          </div>
          <p className="mt-2 font-body text-body-sm text-text-secondary">{EFFECTS.find((e) => e.id === effect)?.text}</p>
          <p id="seconds-label" className="mt-4 mb-2 font-label text-label-md text-text-secondary">
            Time per slide <span className="font-body text-body-sm">(how long each photo stays on screen)</span>
          </p>
          <div role="radiogroup" aria-labelledby="seconds-label" className="grid grid-cols-4 gap-2">
            {SECONDS.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={seconds === n}
                aria-label={`${n} seconds`}
                onClick={() => change(() => setSeconds(n))}
                className={`min-h-11 rounded-full font-label text-label-lg ring-1 ${
                  seconds === n ? "bg-chili-subtle text-text-primary ring-primary-container" : "bg-surface-elevated text-text-secondary ring-border-subtle"
                }`}
              >
                {n}s
              </button>
            ))}
          </div>
          <p className="mt-2 font-body text-body-sm text-text-secondary">
            Visitors can also swipe on phones, use the arrows on computers, or tap the dots. It pauses while someone touches or hovers over it. Phones set to
            &quot;reduce motion&quot; always get the gentle fade.
          </p>
        </Card>

        <div className="flex flex-col gap-2 rounded-xl bg-surface-card/95 p-3 ring-1 ring-border-subtle">
          {error && <p role="alert" className="font-body text-body-sm text-chili-neon">{error}</p>}
          {saved && !error && <p className="font-body text-body-sm text-mint-glow">Saved. The home page is updated.</p>}
          <button type="button" onClick={save} disabled={pending} className={btnPrimary}>
            <Icon name="check" size={18} /> {pending ? "Saving…" : "Save showcase"}
          </button>
        </div>
      </div>
    </div>
  );
}
