import type { DealStatus } from "@/lib/deal-time";
import type { MenuItem } from "@/lib/types";
import { DealTimeBadge } from "./DealTime";

const PILL = "rounded-full bg-surface-card px-2 py-0.5 font-label text-caption font-semibold text-text-primary";

/** Small quiet pills on the photo: they inform, the name and price lead. */
export function ItemBadges({ item, timeStatus, className = "" }: { item: MenuItem; timeStatus?: DealStatus; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {!item.is_available && <span className={PILL}>Sold out</span>}
      {item.is_new && <span className={PILL}>New</span>}
      {item.is_spicy && (
        <span className={PILL}>
          <span aria-hidden>🌶️</span> Spicy
        </span>
      )}
      {item.type === "DEAL" && !item.is_new && <span className={PILL}>Deal</span>}
      {timeStatus && <DealTimeBadge status={timeStatus} />}
    </div>
  );
}
