import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "See all",
  id,
  arrows = true,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  id?: string;
  /** leaves room for the carousel arrows on laptops */
  arrows?: boolean;
}) {
  return (
    <Reveal className="mb-4 flex items-end justify-between gap-4 md:mb-6">
      <div>
        {eyebrow && <p className="font-label text-caption font-semibold uppercase tracking-wide text-text-secondary">{eyebrow}</p>}
        <h2 id={id} className="mt-1 font-display text-section text-text-primary">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className={`-my-2 flex min-h-11 shrink-0 items-center gap-1 font-label text-body font-semibold text-primary hover:text-text-primary ${arrows ? "md:mr-28" : ""}`}
        >
          {linkLabel} <Icon name="chevron_right" size={18} />
        </Link>
      )}
    </Reveal>
  );
}
