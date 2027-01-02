"use client";

import { Icon } from "@/components/Icon";
import { startInstall } from "@/lib/install";
import { useInstallWay } from "./InstallSteps";

/** "Install app" in the footer. */
export function InstallButton() {
  if (useInstallWay("none") === "none") return null;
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

/**
 * "Install" in the top bar: stays when the message is closed, hides once the app is installed.
 * Part of the page from the start, so the top bar doesn't move while loading.
 */
export function TopInstallButton() {
  if (useInstallWay("manual") === "none") return null;
  return (
    <button
      type="button"
      onClick={startInstall}
      data-opens-prompt=""
      aria-label="Install the app"
      className="flex h-11 min-w-11 items-center justify-center gap-1 rounded-full font-label text-caption font-semibold text-primary ring-1 ring-inset ring-primary-container transition-colors hover:bg-chili-subtle min-[360px]:px-2 min-[390px]:px-3 [@media(display-mode:standalone)]:hidden"
    >
      <Icon name="download" size={18} />
      <span className="max-[359px]:hidden">Install</span>
    </button>
  );
}
