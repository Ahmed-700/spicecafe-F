"use client";

import { useSyncExternalStore } from "react";
import { GlidePill } from "@/components/GlidePill";
import { Icon } from "@/components/Icon";
import { getTheme, setTheme, subscribeTheme, type Theme } from "@/lib/theme";

function useTheme(): Theme {
  // server render assumes light; the inline <head> script has already set the real theme
  return useSyncExternalStore(subscribeTheme, getTheme, () => "light");
}

/** Round icon button (site header on tablets/desktops, admin header). */
export function ThemeIconButton({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={`flex h-11 w-11 items-center justify-center rounded-full bg-surface-elevated text-text-secondary ring-1 ring-border-subtle transition-colors hover:text-text-primary dark:ring-0 ${className}`}
    >
      <Icon name={theme === "dark" ? "light_mode" : "dark_mode"} size={20} />
    </button>
  );
}

/** "Appearance: Light / Dark" switch (site footer, mainly for phones). */
export function ThemeSegmented({ className = "" }: { className?: string }) {
  const theme = useTheme();
  const options: { value: Theme; label: string; icon: "light_mode" | "dark_mode" }[] = [
    { value: "light", label: "Light", icon: "light_mode" },
    { value: "dark", label: "Dark", icon: "dark_mode" },
  ];
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <span id="appearance-label" className="font-label text-caption font-semibold uppercase text-text-secondary">
        Appearance
      </span>
      <div role="radiogroup" aria-labelledby="appearance-label" className="group/glide relative isolate flex rounded-full bg-surface-elevated p-1 ring-1 ring-border-subtle dark:ring-0">
        <GlidePill activeKey={theme} layerClassName="inset-x-0 inset-y-1 drop-shadow-sm" className="bg-surface-card dark:bg-surface-container-high" />
        {options.map((o) => {
          const active = theme === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              data-glide={o.value}
              onClick={() => setTheme(o.value)}
              className={`flex min-h-11 items-center gap-1 rounded-full px-4 font-label text-caption font-semibold transition-colors ${
                active
                  ? "bg-surface-card text-text-primary shadow-sm group-data-[glide=ready]/glide:bg-transparent group-data-[glide=ready]/glide:shadow-none dark:bg-surface-container-high"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              <Icon name={o.icon} size={18} fill={active} />
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
