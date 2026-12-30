// "Install app": which way this browser can install the site, and whether the visitor
// closed the banner. Used by the banner (AppPrompts) and the footer button.

type InstallEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    __installEvent?: InstallEvent | null;
  }
}

/** prompt = the browser's own install window; ios = by hand from the Share menu; none = can't, or already installed */
export type InstallWay = "none" | "prompt" | "ios";

const CLOSED_KEY = "spices-install-closed";
const CLOSED_FOR_MS = 7 * 24 * 60 * 60 * 1000;
const CHANGE = "spices-install-change";

/**
 * Runs in <head> before React loads (see app/layout.tsx), so the browser's one-time
 * install event is never missed. Must stay tiny and self-contained.
 */
export const INSTALL_INIT_SCRIPT = `(function(){function c(){window.dispatchEvent(new Event("${CHANGE}"))}window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installEvent=e;c()});window.addEventListener("appinstalled",function(){window.__installEvent=null;c()})})()`;

// kept in memory too, for browsers that block localStorage
let closedAt = 0;
let openedByHand = false;

const changed = () => window.dispatchEvent(new Event(CHANGE));

export function subscribeInstall(onChange: () => void) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(CHANGE, onChange);
  standalone.addEventListener?.("change", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    standalone.removeEventListener?.("change", onChange);
  };
}

function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  // browsers inside other apps have no "Add to Home Screen"
  if (/FBAN|FBAV|Instagram|TikTok|musical_ly|Snapchat|Line\//.test(ua)) return false;
  // iPads can say they are a Mac, but no Mac has a touch screen
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function getInstallWay(): InstallWay {
  if (isInstalled()) return "none";
  if (window.__installEvent) return "prompt";
  return isIos() ? "ios" : "none";
}

export function isBannerOpen() {
  if (getInstallWay() === "none") return false;
  if (openedByHand) return true;
  let closed = closedAt;
  try {
    closed = Math.max(closed, Number(localStorage.getItem(CLOSED_KEY)) || 0);
  } catch {
    /* blocked storage: memory only */
  }
  return Date.now() - closed >= CLOSED_FOR_MS;
}

/** Hides the banner for 7 days. */
export function closeBanner() {
  openedByHand = false;
  closedAt = Date.now();
  try {
    localStorage.setItem(CLOSED_KEY, String(closedAt));
  } catch {
    /* blocked storage: memory only */
  }
  changed();
}

/** Call only from a tap: opens the browser's install window, or the iPhone steps. */
export async function startInstall() {
  const event = window.__installEvent;
  if (!event) {
    if (getInstallWay() === "ios") {
      openedByHand = true;
      changed();
    }
    return;
  }
  // the event works only once
  window.__installEvent = null;
  changed();
  try {
    await event.prompt();
    // said no: don't ask again straight away
    if ((await event.userChoice).outcome === "dismissed") closeBanner();
  } catch {
    /* the browser refused to open it; it sends a new event when it is ready again */
  }
}
