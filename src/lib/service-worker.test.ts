import { describe, expect, it } from "vitest";
import { OFFLINE_URL, serviceWorkerSource } from "./service-worker";

const ORIGIN = "https://www.spices.cafe";

/** Runs the real service worker code with stand-ins for the browser's caches and network. */
function startWorker({ online = true } = {}) {
  const stores = new Map<string, Map<string, Response>>();
  const keyOf = (r: { url: string } | string) => new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname;
  const open = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      match: async (r: Request | string) => store.get(keyOf(r))?.clone(),
      put: async (r: Request, res: Response) => void store.set(keyOf(r), res),
      keys: async () => [...store.keys()],
      delete: async (k: string) => store.delete(k),
      addAll: async (rs: { url: string }[]) => rs.forEach((r) => store.set(keyOf(r), new Response(`saved ${keyOf(r)}`))),
    };
  };
  const caches = {
    open: async (name: string) => open(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (r: string) => [...stores.values()].map((s) => s.get(keyOf(r))).find(Boolean)?.clone(),
  };
  const listeners: Record<string, (event: unknown) => void> = {};
  let skipped = false;
  const self = {
    location: { origin: ORIGIN },
    clients: { claim: async () => {} },
    skipWaiting: () => void (skipped = true),
    addEventListener: (type: string, fn: (event: unknown) => void) => void (listeners[type] = fn),
  };
  const fetchFake = async () => {
    if (!online) throw new TypeError("Failed to fetch");
    return new Response("from network");
  };
  class FakeRequest {
    constructor(public url: string) {}
  }
  new Function("self", "caches", "fetch", "Request", serviceWorkerSource("v2"))(self, caches, fetchFake, FakeRequest);

  const lifecycle = async (type: "install" | "activate") => {
    let work: Promise<unknown> = Promise.resolve();
    listeners[type]({ waitUntil: (p: Promise<unknown>) => void (work = p) });
    await work;
  };
  /** undefined = the service worker left the request alone */
  const request = async (path: string, init: { method?: string; mode?: string } = {}) => {
    let answer: Promise<Response> | undefined;
    listeners.fetch({
      request: { method: "GET", mode: "cors", ...init, url: new URL(path, ORIGIN).href },
      respondWith: (p: Promise<Response>) => void (answer = p),
    });
    const text = await (await answer)?.text();
    await new Promise((r) => setTimeout(r, 0));
    return text;
  };
  const saved = () => [...stores.values()].flatMap((s) => [...s.keys()]);
  return { lifecycle, request, saved, stores, message: (data: unknown) => listeners.message({ data, ports: [] }), skipped: () => skipped };
}

describe("service worker", () => {
  it("leaves admin, api, form posts and other sites alone", async () => {
    const sw = startWorker();
    expect(await sw.request("/admin", { mode: "navigate" })).toBeUndefined();
    expect(await sw.request("/admin/login", { mode: "navigate" })).toBeUndefined();
    expect(await sw.request("/api/keep-alive")).toBeUndefined();
    expect(await sw.request("/menu", { method: "POST" })).toBeUndefined();
    expect(await sw.request("https://example.supabase.co/rest/v1/items")).toBeUndefined();
    expect(sw.saved()).toEqual([]);
  });

  it("never saves pages or page data", async () => {
    const sw = startWorker();
    expect(await sw.request("/menu", { mode: "navigate" })).toBe("from network");
    expect(await sw.request("/menu?_rsc=abc")).toBeUndefined();
    expect(sw.saved()).toEqual([]);
  });

  it("saves built files", async () => {
    const sw = startWorker();
    await sw.request("/_next/static/chunks/a.js");
    expect(sw.saved()).toEqual(["/_next/static/chunks/a.js"]);
  });

  it("shows the offline page without internet", async () => {
    const sw = startWorker({ online: false });
    await sw.lifecycle("install");
    expect(await sw.request("/menu", { mode: "navigate" })).toBe(`saved ${OFFLINE_URL}`);
  });

  it("waits for the visitor before replacing the old version", async () => {
    const sw = startWorker();
    await sw.lifecycle("install");
    expect(sw.skipped()).toBe(false);
    sw.message("SKIP_WAITING");
    expect(sw.skipped()).toBe(true);
  });

  it("removes the old version's offline files", async () => {
    const sw = startWorker();
    sw.stores.set("spices-shell-v1", new Map());
    await sw.lifecycle("install");
    await sw.lifecycle("activate");
    expect([...sw.stores.keys()]).toEqual(["spices-shell-v2"]);
  });
});
