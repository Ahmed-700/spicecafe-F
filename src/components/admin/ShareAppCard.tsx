"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { copyText } from "@/lib/copy-text";
import { btnPrimary, btnSecondary, Card } from "./ui";

/** Admin: the link and QR code customers use to install the app (images: scripts/gen-install-qr.mjs). */
export function ShareAppCard({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const newTab = { target: "_blank", rel: "noopener noreferrer" };
  const message = `Order faster with the Spices Cafe app 🌶️\nTap to install: ${url}`;
  return (
    <Card className="mb-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Image src="/install/qr.png" alt="QR code that opens the install page" width={120} height={120} unoptimized className="shrink-0 rounded-lg bg-white ring-1 ring-border-subtle" />
        <div className="min-w-0">
          <h2 className="font-display text-headline-sm text-text-primary">Share the app</h2>
          <p className="max-w-2xl font-body text-body-sm text-text-secondary">
            Customers scan the code or open <span className="font-semibold text-text-primary">{url.replace("https://", "")}</span> to
            install the app. Print it for tables, the counter or delivery boxes. The code never expires.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="/install/print" {...newTab} className={btnPrimary}>
              <Icon name="print" size={18} /> Print QR
            </a>
            <a href="/install/poster.png" download="Spices-Cafe-Install-QR.png" className={btnSecondary}>
              <Icon name="download" size={18} /> Download QR
            </a>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} {...newTab} className={btnSecondary}>
              <WhatsAppIcon size={18} className="text-mint-glow" /> Share on WhatsApp
            </a>
            <button type="button" onClick={() => copyText(url).then(() => setCopied(true))} className={btnSecondary}>
              <Icon name={copied ? "check" : "content_copy"} size={18} /> <span role="status">{copied ? "Link copied" : "Copy link"}</span>
            </button>
            <a href="/install" {...newTab} className={btnSecondary}>
              <Icon name="visibility" size={18} /> View
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
}
