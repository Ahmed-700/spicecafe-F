"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { btnPrimary, btnSecondary, Card } from "./ui";

type Action = "download" | "view" | "share" | "copy";

// Three menu designs side by side until the owner picks one (then remove the others here
// and in src/lib/menu-pdf).
const DESIGNS = [
  { id: 1, name: "Design 1", note: "Light · 3 pages, best for printing", query: "", file: "Spices-Cafe-Menu.pdf", swatch: "bg-[#FBF8F3] border-[#E0D8CC]" },
  { id: 2, name: "Design 2", note: "Dark & Gold · with photos, best for phones", query: "?design=2", file: "Spices-Cafe-Menu-Design-2.pdf", swatch: "bg-[#151517] border-[#C99E4E]" },
  { id: 3, name: "Design 3", note: "Classic · one styled page per section, like the printed menu", query: "?design=3", file: "Spices-Cafe-Menu-Design-3.pdf", swatch: "bg-[#581523] border-[#D4AF5A]" },
] as const;

const LABEL: Record<Action, string> = { download: "Download", view: "View", share: "Share on WhatsApp", copy: "Copy link" };

/** Admin: download / share the printable menu (always made from the live menu). */
export function MenuPdfCard({ url }: { url: string }) {
  const [pending, setPending] = useState<Action | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // close the design chooser on Escape or a click elsewhere
  useEffect(() => {
    if (!pending) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPending(null);
    const click = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setPending(null);
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", click);
    };
  }, [pending]);

  async function copy(link: string, id: number) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // older browsers: select-and-copy fallback
      const t = document.createElement("textarea");
      t.value = link;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setPending(null);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  }

  const toggle = (a: Action) => setPending((p) => (p === a ? null : a));

  return (
    <Card className="mb-6">
      <div ref={box}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-chili-subtle text-primary-container">
              <Icon name="menu_book" size={22} />
            </span>
            <div>
              <h2 className="font-display text-headline-sm text-text-primary">Menu PDF</h2>
              <p className="max-w-xl font-body text-body-sm text-text-secondary">
                A printable menu with all categories and prices, made from the website menu. It always shows today&apos;s prices, so
                after a change just download or share it again. There are three designs to choose from.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:shrink-0 lg:flex-nowrap">
            {(["download", "view", "share", "copy"] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => toggle(a)}
                aria-expanded={pending === a}
                aria-controls="menu-pdf-designs"
                className={a === "download" ? btnPrimary : btnSecondary}
              >
                {a === "share" ? (
                  <WhatsAppIcon size={18} className="text-mint-glow" />
                ) : (
                  <Icon name={a === "download" ? "download" : a === "view" ? "visibility" : copied ? "check" : "content_copy"} size={18} />
                )}
                {a === "copy" && copied ? `Design ${copied} link copied` : LABEL[a]}
                <Icon name="chevron_right" size={18} className={`transition-transform ${pending === a ? "-rotate-90" : "rotate-90"}`} />
              </button>
            ))}
          </div>
        </div>

        {pending && (
          <div id="menu-pdf-designs" className="mt-4 rounded-lg border border-border-subtle bg-surface-container p-3">
            <p className="mb-2 font-body text-body-sm text-text-secondary">{LABEL[pending]}: which design?</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {DESIGNS.map((d) => {
                const link = `${url}${d.query}`;
                const inner = (
                  <>
                    <span className={`h-10 w-8 shrink-0 rounded-sm border-2 ${d.swatch}`} aria-hidden />
                    <span className="text-left">
                      <span className="block font-body text-label-lg text-text-primary">
                        {LABEL[pending]} {d.name}
                      </span>
                      <span className="block font-body text-body-sm text-text-secondary">{d.note}</span>
                    </span>
                  </>
                );
                const cls = `${btnSecondary} h-auto w-full justify-start gap-3 py-2.5`;
                if (pending === "copy")
                  return (
                    <button key={d.id} type="button" className={cls} onClick={() => copy(link, d.id)}>
                      {inner}
                    </button>
                  );
                const href =
                  pending === "download"
                    ? `/menu.pdf${d.query ? `${d.query}&download=1` : "?download=1"}`
                    : pending === "view"
                      ? `/menu.pdf${d.query}`
                      : `https://wa.me/?text=${encodeURIComponent(`Spices Cafe menu with prices 🌶️\n${link}`)}`;
                return (
                  <a
                    key={d.id}
                    href={href}
                    className={cls}
                    onClick={() => setPending(null)}
                    {...(pending === "download" ? { download: d.file } : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    {inner}
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
