// "Install app": how this browser can install the site, and whether the visitor closed
// the message. Used by the message (AppPrompts), the buttons and the /install page.

type InstallEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    __installEvent?: InstallEvent | null;
    __installed?: boolean;
  }
}

/**
 * prompt = the browser's own install window; ios = by hand from the Share menu;
 * inapp = inside Facebook, Instagram...: open in a real browser first;
 * manual = the browser offers no window (yet): its menu; none = already installed
 */
export type InstallWay = "none" | "prompt" | "ios" | "inapp" | "manual";

const CLOSED_KEY = "spices-install-closed";
/** A closed message comes back on the next visit, or after this long away from the site. */
export const AWAY_MS = 30 * 60 * 1000;
const CHANGE = "spices-install-change";

/**
 * Runs in <head> before React loads (see app/layout.tsx), so the browser's one-time
 * install event is never missed. Must stay tiny and self-contained.
 */
export const INSTALL_INIT_SCRIPT = `(function(){function c(){window.dispatchEvent(new Event("${CHANGE}"))}window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installEvent=e;window.__installed=false;c()});window.addEventListener("appinstalled",function(){window.__installEvent=null;window.__installed=true;c()});if(navigator.getInstalledRelatedApps)navigator.getInstalledRelatedApps().then(function(a){if(a.length&&!window.__installEvent){window.__installed=true;c()}}).catch(function(){})})()`;

const changed = () => window.dispatchEvent(new Event(CHANGE));

/* ---- closed for this visit ---- */
// sessionStorage ends with the tab. It holds when the visitor was last here, because phones
// bring old tabs back with their sessionStorage. Kept in memory too, for blocked storage.
let closed: boolean | null = null; // null = not read yet
let hiddenAt = 0;
let openedByHand = false;

export const isAway = (lastSeen: number, now: number) => !(now - lastSeen < AWAY_MS);

function remember(lastSeen: number | null) {
  try {
    if (lastSeen == null) sessionStorage.removeItem(CLOSED_KEY);
    else sessionStorage.setItem(CLOSED_KEY, String(lastSeen));
  } catch {
    /* blocked storage: memory only */
  }
}

function isClosed() {
  if (closed == null) {
    closed = false;
    try {
      const lastSeen = sessionStorage.getItem(CLOSED_KEY);
      closed = lastSeen != null && !isAway(Number(lastSeen), Date.now());
    } catch {
      /* blocked storage: memory only */
    }
  }
  return closed;
}

function onVisibility() {
  if (document.visibilityState === "hidden") {
    hiddenAt = Date.now();
    if (isClosed()) remember(hiddenAt);
  } else if (isClosed() && hiddenAt && isAway(hiddenAt, Date.now())) {
    closed = false;
    remember(null);
    changed();
  }
}

export function subscribeInstall(onChange: () => void) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(CHANGE, onChange);
  standalone.addEventListener?.("change", onChange);
  // the same function every time, so it is only added once; it stays for the whole visit
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    standalone.removeEventListener?.("change", onChange);
  };
}

/* ---- which way ---- */
function isInstalled() {
  return (
    window.__installed === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Which steps a browser needs when it offers no install window of its own. */
export function wayFromBrowser(ua: string, platform: string, touchPoints: number): InstallWay {
  // browsers inside other apps can't install anything ("; wv)" = any Android app)
  if (/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|; wv\)/.test(ua)) return "inapp";
  // iPads can say they are a Mac, but no Mac has a touch screen
  if (/iPad|iPhone|iPod/.test(ua) || (platform === "MacIntel" && touchPoints > 1)) return "ios";
  return "manual";
}

export function getInstallWay(): InstallWay {
  if (isInstalled()) return "none";
  if (window.__installEvent) return "prompt";
  return wayFromBrowser(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
}

/** "auto" = shows by itself; "asked" = the visitor tapped an install button; null = not shown */
export function getBanner(): "auto" | "asked" | null {
  const way = getInstallWay();
  if (way === "none") return null;
  if (openedByHand) return "asked";
  // by itself only where installing is sure to work
  return (way === "prompt" || way === "ios") && !isClosed() ? "auto" : null;
}

/** Hides the message until the next visit. */
export function closeBanner() {
  openedByHand = false;
  closed = true;
  remember(Date.now());
  changed();
}

/** Call only from a tap: opens the browser's install window, or shows the steps for this browser. */
export async function startInstall() {
  const event = window.__installEvent;
  if (!event) {
    openedByHand = true;
    changed();
    return;
  }
  // the event works only once
  window.__installEvent = null;
  openedByHand = false;
  changed();
  try {
    await event.prompt();
    // said no: don't ask again during this visit
    if ((await event.userChoice).outcome === "dismissed") closeBanner();
  } catch {
    /* the browser refused to open it; it sends a new event when it is ready again */
  }
}
