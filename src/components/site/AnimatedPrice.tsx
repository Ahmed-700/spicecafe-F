import { formatRs } from "@/lib/format";

/** Price that rolls up when it changes (size / quantity / add-ons). Pure CSS. */
export function AnimatedPrice({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className}`}>
      <span key={value} className="anim-roll inline-block">
        {formatRs(value)}
      </span>
    </span>
  );
}
