"use client";

import { Icon } from "@/components/Icon";
import { dealWindow, describeWindow } from "@/lib/deal-time";
import { DAYS, type DayKey } from "@/lib/hours";
import { inputCls } from "./ui";

export type DealHoursValue = { timed: boolean; from: string; until: string; days: DayKey[] };

const DAY_SHORT: Record<DayKey, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };

const PRESETS = [
  { label: "Lunch", from: "12:00", until: "16:00" },
  { label: "Dinner", from: "19:00", until: "23:00" },
  { label: "Late night", from: "21:00", until: "00:00" },
];

/** Starting value from a saved item ("12:00:00" from the database -> "12:00"). */
export function dealHoursFrom(item: { available_from: string | null; available_until: string | null; available_days: string[] | null } | null): DealHoursValue {
  const days = (item?.available_days ?? []).filter((d): d is DayKey => (DAYS as readonly string[]).includes(d));
  return {
    timed: Boolean(item?.available_from && item?.available_until),
    from: item?.available_from?.slice(0, 5) ?? "12:00",
    until: item?.available_until?.slice(0, 5) ?? "16:00",
    days: days.length ? days : [...DAYS],
  };
}

/** "When is this deal available?": All day, or From/Until (+ days), with one-tap presets. */
export function DealHours({ value, onChange, note }: { value: DealHoursValue; onChange: (v: DealHoursValue) => void; note?: string | null }) {
  const set = (patch: Partial<DealHoursValue>) => onChange({ ...value, ...patch });
  const toggleDay = (d: DayKey) => {
    const has = value.days.includes(d);
    if (has && value.days.length === 1) return; // at least one day
    set({ days: has ? value.days.filter((x) => x !== d) : DAYS.filter((x) => x === d || value.days.includes(x)) });
  };
  const same = value.timed && value.from === value.until;
  const summary =
    value.timed && value.from && value.until && !same
      ? describeWindow(dealWindow({ available_from: value.from, available_until: value.until, available_days: value.days })!)
      : null;

  const choice = (timed: boolean, title: string, text: string) => (
    <label
      className={`flex flex-1 cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container ${
        value.timed === timed ? "bg-chili-subtle ring-primary-container" : "bg-surface-elevated ring-border-subtle"
      }`}
    >
      <input type="radio" name="deal-hours" className="mt-1 h-4 w-4 accent-[#d62839]" checked={value.timed === timed} onChange={() => set({ timed })} />
      <span>
        <span className="block font-label text-label-lg text-text-primary">{title}</span>
        <span className="block font-body text-body-sm text-text-secondary">{text}</span>
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        {choice(false, "All day", "Customers can order it whenever the cafe takes orders.")}
        {choice(true, "Only at certain times", "e.g. a lunch deal from 12 PM to 4 PM.")}
      </div>

      {value.timed && (
        <>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const on = value.from === p.from && value.until === p.until;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => set({ from: p.from, until: p.until })}
                  aria-pressed={on}
                  className={`min-h-10 rounded-full px-3 font-label text-label-md ring-1 ${on ? "bg-amber-subtle text-amber-flame ring-amber-flame/40" : "bg-surface-elevated text-text-secondary ring-border-subtle hover:text-text-primary"}`}
                >
                  {p.label} ·{" "}
                  {describeWindow(dealWindow({ available_from: p.from, available_until: p.until, available_days: null })!)}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-text-secondary">From</span>
              <input type="time" className={inputCls} value={value.from} onChange={(e) => set({ from: e.target.value })} required />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-text-secondary">Until</span>
              <input type="time" className={inputCls} value={value.until} onChange={(e) => set({ until: e.target.value })} required />
            </label>
          </div>

          <fieldset>
            <legend className="mb-2 font-label text-label-md text-text-secondary">On these days</legend>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const on = value.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    aria-pressed={on}
                    className={`min-h-10 min-w-12 rounded-lg px-2 font-label text-label-md ring-1 ${on ? "bg-primary-container text-on-primary-container ring-primary-container" : "bg-surface-elevated text-text-secondary ring-border-subtle"}`}
                  >
                    {DAY_SHORT[d]}
                  </button>
                );
              })}
              {value.days.length < 7 && (
                <button type="button" onClick={() => set({ days: [...DAYS] })} className="min-h-10 rounded-lg px-2 font-label text-label-md text-primary">
                  Every day
                </button>
              )}
            </div>
          </fieldset>

          {same ? (
            <p role="alert" className="font-body text-body-sm text-chili-neon">The start and end time can&apos;t be the same.</p>
          ) : (
            summary && (
              <p className="flex items-start gap-2 rounded-lg bg-mint-subtle p-3 font-body text-body-sm text-text-primary">
                <Icon name="schedule" size={18} className="mt-0.5 shrink-0 text-mint-glow" />
                <span>
                  Customers can order this deal <b>{summary}</b>
                  {value.days.length === 7 ? " every day" : ""}. Outside these hours it stays on the website, greyed out, with its hours shown.
                </span>
              </p>
            )
          )}
          {note && <p className="font-body text-body-sm text-amber-flame">{note}</p>}
        </>
      )}
    </div>
  );
}
