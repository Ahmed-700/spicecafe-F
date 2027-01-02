"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { btnPrimary } from "./ui";

/** The A4 QR page on its own; opens the print window as soon as the picture is there. */
export function PrintPoster() {
  const poster = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let left = false;
    poster.current
      ?.decode()
      .then(() => {
        if (!left) window.print();
      })
      .catch(() => {
        /* picture didn't load: the Print button is still there */
      });
    return () => {
      left = true;
    };
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center gap-4 bg-white p-4 print:block print:min-h-0 print:p-0">
      <style>{"@page { size: A4; margin: 0 }"}</style>
      <button type="button" onClick={() => window.print()} className={`${btnPrimary} no-print`}>
        <Icon name="print" size={20} /> Print
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element -- printed at full quality, straight from the file */}
      <img
        ref={poster}
        src="/install/poster.png"
        width={1654}
        height={2339}
        alt="Scan to install the Spices Cafe app: www.spices.cafe/install"
        className="h-auto w-full max-w-xl shadow-soft print:mx-auto print:h-[99vh] print:w-auto print:max-w-full print:object-contain print:shadow-none"
      />
    </main>
  );
}
