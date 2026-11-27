// Light / dark theme, stored in the visitor's browser (localStorage).
// The inline script below runs in <head> before the first paint, so the page
// never flashes the wrong theme. Light is the default.

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "spices-theme";

/** Browser address-bar colour per theme (matches the page background). */
export const THEME_COLOR: Record<Theme, string> = { light: "#faf7f2", dark: "#111317" };

/** Runs before the first paint (see app/layout.tsx). Must stay tiny and self-contained. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}")==="dark"?"dark":"light";var d=document.documentElement;d.setAttribute("data-theme",t);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="dark"?"${THEME_COLOR.dark}":"${THEME_COLOR.light}")}catch(e){}})()`;

const EVENT = "spices-themechange";

export function getTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode: the theme still applies for this visit */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeTheme(callback: () => void) {
  window.addEventListener(EVENT, callback);
  // another tab changed it
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) {
      document.documentElement.setAttribute("data-theme", e.newValue === "dark" ? "dark" : "light");
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}
