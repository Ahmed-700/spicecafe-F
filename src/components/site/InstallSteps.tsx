"use client";

import { useSyncExternalStore } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { getInstallWay, subscribeInstall, type InstallWay } from "@/lib/install";

/** `before` = what the page shows until the browser has been checked. */
export function useInstallWay(before: InstallWay) {
  return useSyncExternalStore<InstallWay>(subscribeInstall, getInstallWay, () => before);
}

type Step = { icon: IconName; text: string };

/** What to do by hand, for browsers that don't open an install window. */
export function installSteps(way: InstallWay): Step[] {
  if (way === "ios")
    return [
      { icon: "ios_share", text: "Tap Share. Can’t see it? Tap ••• first." },
      { icon: "add_box", text: "Choose “Add to Home Screen”, then Add." },
    ];
  if (way === "inapp")
    return [
      { icon: "more_vert", text: "Tap the menu (⋮ or •••) in the corner." },
      { icon: "open_in_new", text: "Choose “Open in browser”, then install from there." },
    ];
  if (/Android/.test(navigator.userAgent))
    return [
      { icon: "more_vert", text: "Open your browser’s menu (⋮)." },
      { icon: "add_box", text: "Choose “Install app” or “Add to Home screen”." },
    ];
  return [
    { icon: "more_vert", text: "In Chrome or Edge, open the browser menu and choose Install." },
    { icon: "add_box", text: "In Safari on a Mac, choose File, then “Add to Dock”." },
  ];
}

export function InstallSteps({ way, large = false }: { way: InstallWay; large?: boolean }) {
  return (
    <ol className={`flex flex-col text-left ${large ? "gap-4" : "mt-2 gap-2"}`}>
      {installSteps(way).map((s) => (
        <li key={s.text} className={`flex items-center font-body text-text-secondary ${large ? "gap-4 text-body" : "gap-2 text-caption"}`}>
          <span
            className={`flex shrink-0 items-center justify-center rounded-full bg-chili-subtle text-chili-neon ${large ? "h-12 w-12" : "h-8 w-8"}`}
          >
            <Icon name={s.icon} size={large ? 24 : 18} />
          </span>
          <span>{s.text}</span>
        </li>
      ))}
    </ol>
  );
}
