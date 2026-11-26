import "server-only";

/**
 * Tiny rate limiter. The default driver is in-memory (fine for one server or
 * dev). On serverless hosting with many instances, plug in a shared store
 * (e.g. Upstash Redis) by implementing `RateLimitStore` and calling
 * `setRateLimitStore()` once at startup.
 */
export interface RateLimitStore {
  /** Record a hit and return how many hits `key` had in the last `windowMs`. */
  hit(key: string, windowMs: number): Promise<number>;
}

class MemoryStore implements RateLimitStore {
  private hits = new Map<string, number[]>();
  async hit(key: string, windowMs: number) {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < windowMs);
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) {
      for (const [k, v] of this.hits) if (v.every((t) => now - t >= windowMs)) this.hits.delete(k);
    }
    return recent.length;
  }
}

let store: RateLimitStore = new MemoryStore();
export function setRateLimitStore(s: RateLimitStore) {
  store = s;
}

/** Returns true when the action is allowed. */
export async function rateLimit(key: string, limit: number, windowMs: number) {
  const count = await store.hit(key, windowMs);
  return count <= limit;
}

/** Best-effort client IP from proxy headers. */
export function clientIp(h: Headers) {
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("cf-connecting-ip") ||
    "unknown"
  );
}
