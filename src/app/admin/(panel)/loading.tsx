// Shown instantly when switching admin tabs, until the page's data arrives.
// Grey placeholder blocks shaped like a page header, a toolbar and cards.
export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" data-skeleton className="shine relative overflow-hidden">
      <span className="sr-only">Loading…</span>
      <div className="mb-6 flex flex-col gap-2">
        <div className="h-3 w-24 rounded bg-surface-elevated" />
        <div className="h-9 w-64 max-w-full rounded-lg bg-surface-elevated" />
        <div className="h-4 w-[28rem] max-w-full rounded bg-surface-card" />
      </div>
      <div className="mb-4 h-14 rounded-xl bg-surface-card ring-1 ring-border-subtle" />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3 rounded-xl bg-surface-card p-4 ring-1 ring-border-subtle">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-surface-elevated" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="h-4 w-2/3 rounded bg-surface-elevated" />
                <div className="h-3 w-1/2 rounded bg-surface-elevated" />
              </div>
            </div>
            <div className="h-3 w-full rounded bg-surface-elevated" />
            <div className="h-3 w-5/6 rounded bg-surface-elevated" />
            <div className="mt-1 h-10 w-32 self-end rounded-lg bg-surface-elevated" />
          </div>
        ))}
      </div>
    </div>
  );
}
