// Small shared building blocks for the admin panel (Stitch "Spices Hub" style).

export const inputCls =
  "min-h-11 w-full rounded-lg bg-surface-field px-3 py-2 font-body text-body-md text-text-primary ring-1 ring-border-subtle placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary-container disabled:opacity-60";

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 font-label text-label-lg text-on-primary-container transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50";

export const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-surface-elevated px-4 font-label text-label-lg text-text-primary ring-1 ring-border-subtle transition hover:bg-surface-container-high disabled:opacity-50";

export const btnDanger =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-chili-subtle px-4 font-label text-label-lg text-chili-neon ring-1 ring-chili-neon/30 transition hover:bg-chili-neon/20 disabled:opacity-50";

export function PageHeader({
  crumb,
  title,
  description,
  actions,
}: {
  crumb?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {crumb && <p className="font-label text-label-sm uppercase text-text-secondary">{crumb}</p>}
        <h1 className="font-display text-headline-lg text-text-primary md:text-headline-xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl font-body text-body-md text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-xl bg-surface-card p-4 ring-1 ring-border-subtle md:p-5 ${className}`}>{children}</section>;
}

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-label text-label-md text-text-secondary">{label}</span>
      {children}
      {hint && <span className="font-body text-body-sm text-text-secondary">{hint}</span>}
    </label>
  );
}

/** Accessible on/off switch. The thumb stretches while it travels (squash-* in globals.css). */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  name,
}: {
  checked: boolean;
  onChange?: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  name?: string;
}) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
      <input
        type="checkbox"
        role="switch"
        name={name}
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          e.target.dataset.moved = ""; // the thumb stretches only after a real change, not on page load
          onChange?.(e.target.checked);
        }}
      />
      <span
        aria-hidden
        className="relative h-6 w-11 shrink-0 rounded-full bg-surface-container-high ring-1 ring-border-interactive transition-colors peer-checked:bg-whatsapp peer-focus-visible:ring-2 peer-focus-visible:ring-primary-container after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-[translate] after:duration-250 after:ease-[cubic-bezier(0.3,1.25,0.5,1)] dark:after:bg-text-primary peer-checked:after:translate-x-5 peer-data-[moved]:after:animate-[squash-off_0.25s_ease-out] peer-data-[moved]:peer-checked:after:animate-[squash-on_0.25s_ease-out]"
      />
      <span className="font-label text-label-md text-text-primary">{label}</span>
    </label>
  );
}

export function Badge({ tone = "muted", children }: { tone?: "mint" | "chili" | "amber" | "muted"; children: React.ReactNode }) {
  const cls = {
    mint: "bg-mint-subtle text-mint-glow",
    chili: "bg-chili-subtle text-chili-neon",
    amber: "bg-amber-subtle text-amber-flame",
    muted: "bg-surface-elevated text-text-secondary",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-label text-label-sm ${cls}`}>{children}</span>;
}
