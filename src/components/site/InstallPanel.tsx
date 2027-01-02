"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { startInstall } from "@/lib/install";
import { InstallSteps, useInstallWay } from "./InstallSteps";

/** The main part of /install: one big button, or the steps for this phone or computer. */
export function InstallPanel() {
  const way = useInstallWay("manual");
  const [asked, setAsked] = useState(false);

  if (way === "none") {
    return (
      <p role="status" className="flex items-center gap-4 rounded-xl bg-mint-subtle p-4 text-left font-body text-body text-text-primary">
        <Icon name="check_circle" fill className="shrink-0 text-mint-glow" />
        You have the app. Open it from your home screen.
      </p>
    );
  }
  const steps = way === "ios" || way === "inapp" || (way === "manual" && asked);
  return (
    <div className="flex flex-col gap-6">
      {(way === "prompt" || way === "manual") && (
        <button
          type="button"
          onClick={() => (way === "prompt" ? startInstall() : setAsked(true))}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary-container px-8 font-label text-body font-semibold text-on-primary-container shadow-soft transition hover:brightness-110 active:scale-[0.98]"
        >
          <Icon name="download" size={22} /> Install
        </button>
      )}
      <div role="status">
        {steps && (
          <>
            <p className="mb-4 text-left font-display text-body font-bold text-text-primary">
              {way === "inapp" ? "Open this page in your browser" : "Two quick steps"}
            </p>
            <InstallSteps way={way} large />
          </>
        )}
      </div>
    </div>
  );
}
