import type { DealStatus } from "@/lib/deal-time";
import type { MenuItem } from "@/lib/types";
import { DealTimeBadge } from "./DealTime";

/** Small pill badges on item cards (Stitch style). */
export function ItemBadges({ item, timeStatus, className = "" }: { item: MenuItem; timeStatus?: DealStatus; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {!item.is_available && (
        <span className="rounded-full bg-surface-base/85 px-2 py-1 font-label text-label-sm text-text-primary backdrop-blur-md">
          Sold out
        </span>
      )}
      {item.is_new && (
        <span className="rounded-full bg-whatsapp px-2 py-1 font-label text-label-sm text-on-secondary-fixed">New</span>
      )}
      {item.is_spicy && (
        <span className="rounded-full bg-chili-subtle px-2 py-1 font-label text-label-sm text-chili-neon backdrop-blur-md">
          <span aria-hidden>🌶️</span> Spicy
        </span>
      )}
      {item.type === "DEAL" && !item.is_new && (
        <span className="rounded-full bg-amber-flame px-2 py-1 font-label text-label-sm text-white dark:text-surface-base">Deal</span>
      )}
      {timeStatus && <DealTimeBadge status={timeStatus} />}
    </div>
  );
}
