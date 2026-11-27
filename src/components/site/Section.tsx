import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Reveal } from "./Reveal";

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "See all",
  id,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  id?: string;
}) {
  return (
    <Reveal className="mb-5 flex items-end justify-between gap-4 md:mb-6">
      <div>
        {eyebrow && <p className="font-label text-label-sm uppercase text-primary-container">{eyebrow}</p>}
        <h2 id={id} className="mt-1 font-display text-headline-lg text-text-primary md:text-headline-xl">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="-my-2 flex min-h-11 shrink-0 items-center gap-1 font-label text-label-lg text-primary hover:text-text-primary md:mr-28"
        >
          {linkLabel} <Icon name="chevron_right" size={18} />
        </Link>
      )}
    </Reveal>
  );
}
