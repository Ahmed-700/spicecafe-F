import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { Card, PageHeader } from "@/components/admin/ui";
import { type DashboardRange, getDashboardData } from "@/lib/admin-data";
import { requireOwner } from "@/lib/auth";
import { formatRs, ORDER_TYPE_LABEL } from "@/lib/format";
import type { OrderType } from "@/lib/types";

export const metadata = { title: "Dashboard" };

const RANGES: Record<DashboardRange, string> = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days" };
type Range = DashboardRange;

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const range: Range = sp.range === "7d" || sp.range === "30d" ? sp.range : "today";
  const [staff, { stats: s, error, soldOut, activeItems }] = await Promise.all([requireOwner(), getDashboardData(range)]);

  const tiles: { label: string; value: string; note: string; icon: IconName; tone: string }[] = [
    { label: "Orders", value: String(s.orders_count), note: `${s.cancelled_count} cancelled`, icon: "receipt_long", tone: "text-primary-container" },
    { label: "Revenue (completed)", value: formatRs(s.revenue), note: "Cash collected on completed orders", icon: "payments", tone: "text-mint-glow" },
    { label: "Waiting to confirm", value: String(s.pending_count), note: "New orders not yet confirmed", icon: "hourglass_top", tone: "text-amber-flame" },
    { label: "Average order", value: formatRs(s.avg_order_value), note: "Completed orders", icon: "trending_up", tone: "text-primary" },
  ];

  return (
    <>
      <PageHeader
        crumb="Overview"
        title={`Welcome back, ${staff.name.split(" ")[0]}`}
        description="Sales and orders at a glance. Online ordering can be switched on or off from the green/red button at the top."
        actions={
          <div role="tablist" aria-label="Date range" className="flex gap-1 rounded-lg bg-surface-card p-1 ring-1 ring-border-subtle">
            {(Object.keys(RANGES) as Range[]).map((r) => (
              <Link
                key={r}
                href={r === "today" ? "/admin" : `/admin?range=${r}`}
                role="tab"
                aria-selected={r === range}
                className={`flex min-h-10 items-center rounded-md px-3 font-label text-label-md ${
                  r === range ? "bg-surface-elevated text-text-primary" : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {RANGES[r]}
              </Link>
            ))}
          </div>
        }
      />
      {error && <p className="mb-4 rounded-lg bg-chili-subtle p-3 text-chili-neon">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Card key={t.label}>
            <div className="flex items-start justify-between">
              <p className="font-label text-label-md text-text-secondary">{t.label}</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-elevated">
                <Icon name={t.icon} size={20} className={t.tone} />
              </span>
            </div>
            <p className="mt-3 font-display text-headline-xl text-text-primary">{t.value}</p>
            <p className="font-body text-body-sm text-text-secondary">{t.note}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-display text-headline-sm text-text-primary">Top items · {RANGES[range]}</h2>
          {s.top_items.length === 0 ? (
            <p className="font-body text-body-md text-text-secondary">No orders yet in this period.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {s.top_items.map((t, i) => {
                const max = s.top_items[0].quantity || 1;
                return (
                  <li key={t.name} className="flex items-center gap-3">
                    <span className="w-6 font-display text-body-lg font-bold text-text-secondary">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between font-body text-body-md">
                        <span className="text-text-primary">{t.name}</span>
                        <span className="text-text-secondary">
                          {t.quantity} sold · {formatRs(t.revenue)}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-elevated">
                        <div className="h-full rounded-full bg-primary-container" style={{ width: `${(t.quantity / max) * 100}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-3 font-display text-headline-sm text-text-primary">Orders by type</h2>
            <ul className="flex flex-col gap-2 font-body text-body-md">
              {(["DELIVERY", "TAKEAWAY", "DINE_IN"] as OrderType[]).map((t) => (
                <li key={t} className="flex justify-between">
                  <span className="text-text-secondary">{ORDER_TYPE_LABEL[t]}</span>
                  <span className="font-semibold text-text-primary">{s.by_type[t] ?? 0}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="mb-3 font-display text-headline-sm text-text-primary">Menu</h2>
            <p className="font-body text-body-md text-text-secondary">
              <span className="font-semibold text-mint-glow">{activeItems}</span> items available ·{" "}
              <span className="font-semibold text-chili-neon">{soldOut}</span> sold out
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/admin/orders" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-primary-container px-3 font-label text-label-md text-on-primary-container">
                <Icon name="bolt" size={16} /> Live orders
              </Link>
              <Link href="/admin/menu" className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-surface-elevated px-3 font-label text-label-md text-text-primary">
                <Icon name="edit" size={16} /> Edit menu
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
