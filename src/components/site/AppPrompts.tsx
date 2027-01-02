"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import { closeBanner, getBanner, startInstall, subscribeInstall } from "@/lib/install";
import { APP_VERSION } from "@/lib/service-worker";
import { useCart } from "@/store/cart";
import { InstallSteps, useInstallWay } from "./InstallSteps";
import { useCartHydrated } from "./SiteProvider";

/** Asks a service worker which build it belongs to (null if it doesn't answer). */
function askVersion(worker: ServiceWorker) {
  return new Promise<string | null>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => resolve(String(e.data));
    setTimeout(() => resolve(null), 3000);
    worker.postMessage("GET_VERSION", [port2]);
  });
}

/** Registers the service worker and tells when a newer version of the site is ready. */
function useAppUpdate() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    let registration: ServiceWorkerRegistration | undefined;
    let stopped = false;

    const check = async (worker: ServiceWorker | null | undefined) => {
      if (!worker) return;
      const version = await askVersion(worker);
      if (stopped || !version) return;
      if (version !== APP_VERSION) setReady(true);
      // this page is already the new version: nothing to reload, let the worker take over
      else if (worker === registration?.waiting) worker.postMessage("SKIP_WAITING");
    };
    const onUpdateFound = () => {
      const worker = registration?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed") void check(worker);
      });
    };
    // another tab updated: this one is still on the old version
    const onControllerChange = () => void check(sw.controller);
    // an installed app can stay open for days: look for a new version when it comes back
    const onVisible = () => {
      if (document.visibilityState === "visible") registration?.update().catch(() => {});
    };

    sw.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", onVisible);
    sw.register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((r) => {
        if (stopped) return;
        registration = r;
        r.addEventListener("updatefound", onUpdateFound);
        if (r.installing) onUpdateFound();
        void check(r.waiting);
      })
      .catch(() => {
        /* blocked by the browser: the site works as a normal website */
      });

    return () => {
      stopped = true;
      sw.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", onVisible);
      registration?.removeEventListener("updatefound", onUpdateFound);
    };
  }, []);

  const update = useCallback(async () => {
    const waiting = (await navigator.serviceWorker.getRegistration())?.waiting;
    if (!waiting) return window.location.reload();
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    waiting.postMessage("SKIP_WAITING");
  }, []);

  return { ready, update, later: () => setReady(false) };
}

const PRIMARY =
  "min-h-12 rounded-full bg-primary-container px-6 font-label text-caption font-semibold text-on-primary-container transition hover:brightness-110 active:scale-[0.98]";
const SECONDARY =
  "min-h-12 rounded-full bg-surface-card px-6 font-label text-caption font-semibold text-text-primary ring-1 ring-border-subtle transition hover:bg-surface-container-high active:scale-[0.98]";

const QUIET_PAGES = ["/cart", "/install"];

/** Small card above the bottom menu: "New version ready" or "Install the app" (one at a time). */
export function AppPrompts() {
  const { ready, update, later } = useAppUpdate();
  const way = useInstallWay("none");
  const banner = useSyncExternalStore(subscribeInstall, getBanner, () => null);
  // by itself never over the order form, or on the page that is about installing
  const quiet = QUIET_PAGES.includes(usePathname());
  const bannerOpen = banner === "asked" || (banner === "auto" && !quiet);
  const hasCart = useCart((s) => s.lines.length > 0);
  const cartBar = useCartHydrated() && hasCart;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 flex px-4 md:bottom-6 md:right-auto md:px-6 ${
        cartBar
          ? "bottom-[calc(8rem+env(safe-area-inset-bottom,0px))]"
          : "bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]"
      }`}
    >
      <AnimatePresence mode="wait">
        {ready ? (
          <Card key="update" label="New version ready" onEscape={later}>
            <div role="status" className="min-w-0 flex-1">
              <p className="font-display text-body font-bold text-text-primary">New version ready</p>
              <p className="mt-1 font-body text-caption text-text-secondary">Your cart is kept.</p>
            </div>
            <div className="flex w-full gap-2">
              <button type="button" onClick={update} className={`${PRIMARY} flex-1`}>
                Update
              </button>
              <button type="button" onClick={later} className={`${SECONDARY} flex-1`}>
                Later
              </button>
            </div>
          </Card>
        ) : bannerOpen ? (
          <Card key="install" label="Install the app" onEscape={closeBanner}>
            <Image src="/icons/icon-192.png" alt="" width={48} height={48} className="rounded-xl ring-1 ring-border-subtle" />
            <div className={`min-w-0 flex-1 pr-9 ${way === "prompt" ? "md:pr-0" : ""}`}>
              <p className="font-display text-body font-bold text-text-primary">Install Spices Cafe</p>
              {way !== "prompt" ? (
                <InstallSteps way={way} />
              ) : (
                <p className="mt-1 font-body text-caption text-text-secondary">Order faster, right from your home screen.</p>
              )}
            </div>
            {way === "prompt" && (
              <button type="button" onClick={startInstall} className={`${PRIMARY} w-full md:mr-9 md:w-auto`}>
                Install
              </button>
            )}
            <button
              type="button"
              onClick={closeBanner}
              aria-label="Close"
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary"
            >
              <Icon name="close" size={20} />
            </button>
          </Card>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function Card({ label, onEscape, children }: { label: string; onEscape: () => void; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  // opened from an install button (keyboard or tap): read it out by moving focus here
  useEffect(() => {
    const from = document.activeElement;
    if (from instanceof HTMLElement && from.dataset.opensPrompt !== undefined) {
      ref.current?.focus();
      return () => from.focus();
    }
  }, []);

  return (
    <motion.section
      ref={ref}
      tabIndex={-1}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape") onEscape();
      }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
      transition={{ duration: 0.2 }}
      className="pointer-events-auto relative flex w-full flex-wrap items-center gap-4 rounded-2xl glass p-4 shadow-float outline-none ring-1 ring-border-interactive md:w-[30rem]"
    >
      {children}
    </motion.section>
  );
}
