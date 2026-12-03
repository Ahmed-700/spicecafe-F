"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { btnPrimary, btnSecondary, Card } from "./ui";

/** Admin: download / share the printable menu (always made from the live menu). */
export function MenuPdfCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const share = `https://wa.me/?text=${encodeURIComponent(`Spices Cafe menu with prices 🌶️\n${url}`)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // older browsers: select-and-copy fallback
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="mb-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-chili-subtle text-primary-container">
            <Icon name="menu_book" size={22} />
          </span>
          <div>
            <h2 className="font-display text-headline-sm text-text-primary">Menu PDF</h2>
            <p className="max-w-xl font-body text-body-sm text-text-secondary">
              A printable menu with all categories and prices, made from the website menu. It always shows today&apos;s prices, so
              after a change just download or share it again.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 lg:shrink-0 lg:flex-nowrap">
          <a href="/menu.pdf?download=1" download="Spices-Cafe-Menu.pdf" className={btnPrimary}>
            <Icon name="download" size={18} /> Download PDF
          </a>
          <a href="/menu.pdf" target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            <Icon name="visibility" size={18} /> View
          </a>
          <a href={share} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            <WhatsAppIcon size={18} className="text-mint-glow" /> Share on WhatsApp
          </a>
          <button type="button" onClick={copy} className={btnSecondary} aria-live="polite">
            <Icon name={copied ? "check" : "content_copy"} size={18} /> {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </div>
    </Card>
  );
}
