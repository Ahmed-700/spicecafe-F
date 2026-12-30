"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { getInstallWay, startInstall, subscribeInstall, type InstallWay } from "@/lib/install";

/** "Install app" in the footer: always there for people who closed the banner. */
export function InstallButton() {
  const way = useSyncExternalStore<InstallWay>(subscribeInstall, getInstallWay, () => "none");
  if (way === "none") return null;
  return (
    <button
      type="button"
      onClick={startInstall}
      data-opens-prompt=""
      className="flex min-h-11 items-center gap-2 rounded-full bg-surface-elevated px-6 font-label text-caption font-semibold text-text-primary ring-1 ring-border-subtle transition hover:bg-surface-container-high active:scale-[0.98] dark:ring-0"
    >
      <Icon name="download" size={18} /> Install app
    </button>
  );
}
