"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { formatRs, formatTime, nextStatus, ORDER_TYPE_LABEL, STATUS_LABEL, telHref } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { OrderStatus } from "@/lib/types";
import { type AdminOrder, dayRange, minutesAgo, NEXT_LABEL, ORDER_SELECT, playChime, todayPk, unlockAudio } from "./orders-shared";
import { Badge, btnSecondary, inputCls } from "./ui";

type Tab = "new" | "kitchen" | "ready" | "out" | "done" | "cancelled" | "all";
const TABS: { id: Tab; label: string; statuses: OrderStatus[] | null }[] = [
  { id: "new", label: "New", statuses: ["PENDING"] },
  { id: "kitchen", label: "Preparing", statuses: ["CONFIRMED", "PREPARING"] },
  { id: "ready", label: "Ready", statuses: ["READY"] },
  { id: "out", label: "Out for delivery", statuses: ["OUT_FOR_DELIVERY"] },
  { id: "done", label: "Completed", statuses: ["COMPLETED"] },
  { id: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
  { id: "all", label: "All", statuses: null },
];

const POLL_MS = 10_000;

export function LiveOrders() {
  const supabase = getBrowserClient();
  const [date, setDate] = useState(todayPk);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("new");
  const [typeFilter, setTypeFilter] = useState<"" | AdminOrder["order_type"]>("");
  const [query, setQuery] = useState("");
  const [alerts, setAlerts] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const known = useRef<Set<string> | null>(null);
  const alertsRef = useRef(false);
  useEffect(() => {
    alertsRef.current = alerts;
  }, [alerts]);

  const load = useCallback(async () => {
    const { start, end } = dayRange(date);
    const { data, error } = await supabase
      .from("orders")
      .select(ORDER_SELECT)
      .gte("created_at", start)
      .lt("created_at", end)
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) {
      setError(error.message);
      return;
    }
    setError(null);
    const list = (data ?? []) as AdminOrder[];
    // detect brand-new orders (not on first load)
    const ids = new Set(list.map((o) => o.id));
    if (known.current) {
      const fresh = list.filter((o) => !known.current!.has(o.id) && o.status === "PENDING");
      if (fresh.length && alertsRef.current) {
        playChime();
        try {
          if (Notification.permission === "granted") {
            new Notification(`New order ${fresh[0].order_number}`, {
              body: `${ORDER_TYPE_LABEL[fresh[0].order_type]} · ${formatRs(fresh[0].total)} · ${fresh[0].customer_name}`,
              tag: fresh[0].id,
            });
          }
        } catch {
          /* notifications unsupported */
        }
      }
      if (fresh.length) document.title = `(${fresh.length}) New order! · Spices Hub`;
    }
    known.current = ids;
    setOrders(list);
  }, [supabase, date]);

  // initial load + polling + realtime
  useEffect(() => {
    known.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching external data
    load();
    const poll = setInterval(load, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    const channel = supabase
      .channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => load())
      .subscribe();
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      supabase.removeChannel(channel);
    };
  }, [load, supabase]);

  useEffect(() => {
    const onFocus = () => (document.title = "Live orders · Spices Hub");
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const enableAlerts = async () => {
    const ok = unlockAudio();
    if (ok) playChime();
    try {
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    } catch {
      /* ignore */
    }
    setAlerts(ok);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[\s-]/g, "");
    return (orders ?? []).filter(
      (o) =>
        (!typeFilter || o.order_type === typeFilter) &&
        (!q || o.order_number.toLowerCase().replace(/-/g, "").includes(q) || o.customer_phone.includes(q)),
    );
  }, [orders, typeFilter, query]);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { new: 0, kitchen: 0, ready: 0, out: 0, done: 0, cancelled: 0, all: filtered.length };
    for (const o of filtered) for (const t of TABS) if (t.statuses?.includes(o.status)) c[t.id]++;
    return c;
  }, [filtered]);

  const visible = filtered.filter((o) => {
    const t = TABS.find((x) => x.id === tab)!;
    return !t.statuses || t.statuses.includes(o.status);
  });

  async function changeStatus(o: AdminOrder, status: OrderStatus) {
    let note: string | null = null;
    if (status === "CANCELLED") {
      note = prompt(`Reason for cancelling ${o.order_number}?`);
      if (!note?.trim()) return;
    }
    setBusy(o.id);
    const { error } = await supabase.rpc("update_order_status", { p_order_id: o.id, p_status: status, p_note: note });
    setBusy(null);
    if (error) alert(error.message);
    load();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl bg-surface-card p-3 ring-1 ring-border-subtle md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${inputCls} w-auto`} aria-label="Date" />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className={`${inputCls} w-auto`} aria-label="Order type">
            <option value="">All types</option>
            <option value="DELIVERY">Delivery</option>
            <option value="TAKEAWAY">Take Away</option>
            <option value="DINE_IN">Dine-in</option>
          </select>
          <div className="relative">
            <Icon name="search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Order no. or phone"
              className={`${inputCls} w-52 pl-9`}
              aria-label="Search orders"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={enableAlerts}
          className={alerts ? "inline-flex min-h-11 items-center gap-2 rounded-lg bg-mint-subtle px-4 font-label text-label-lg text-mint-glow" : btnSecondary}
        >
          <Icon name={alerts ? "volume_up" : "notifications"} size={18} />
          {alerts ? "Sound alerts on" : "Turn on sound alerts"}
        </button>
      </div>

      {!alerts && (
        <p className="rounded-lg bg-amber-subtle p-3 font-body text-body-sm text-amber-flame">
          Tap “Turn on sound alerts” once so this screen can ring when a new order comes in. Keep this tab open.
        </p>
      )}
      {error && <p className="rounded-lg bg-chili-subtle p-3 font-body text-body-sm text-chili-neon">Could not load orders: {error}</p>}

      <div role="tablist" aria-label="Order status" className="no-scrollbar flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 font-label text-label-lg transition-colors ${
              tab === t.id ? "bg-surface-elevated text-text-primary ring-1 ring-border-interactive" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {t.label}
            <span
              className={`rounded-md px-1.5 py-0.5 font-label text-label-sm ${
                t.id === "new" && counts.new > 0 ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-text-secondary"
              }`}
            >
              {counts[t.id]}
            </span>
          </button>
        ))}
      </div>

      {orders === null ? (
        <p className="py-10 text-center font-body text-text-secondary">Loading orders…</p>
      ) : visible.length === 0 ? (
        <p className="rounded-xl bg-surface-card py-14 text-center font-body text-body-md text-text-secondary ring-1 ring-border-subtle">
          No orders here{date === todayPk() ? " yet today" : " on this day"}.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {visible.map((o) => {
              const next = nextStatus(o.status, o.order_type);
              const unseen = !o.seen_at && o.status === "PENDING";
              return (
                <motion.li
                  key={o.id}
                  layout
                  initial={{ opacity: 0, y: -16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  className={`flex flex-col gap-3 rounded-xl bg-surface-card p-4 ring-1 ${
                    unseen ? "ring-2 ring-primary-container shadow-[0_0_24px_rgba(255,84,78,0.35)]" : "ring-border-subtle"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/admin/orders/${o.id}`} className="font-display text-headline-sm text-text-primary hover:text-primary">
                        {o.order_number}
                      </Link>
                      <p className="font-body text-body-sm text-text-secondary">
                        {formatTime(o.created_at)} · {minutesAgo(o.created_at, now)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={o.order_type === "DELIVERY" ? "chili" : o.order_type === "TAKEAWAY" ? "amber" : "mint"}>
                        {ORDER_TYPE_LABEL[o.order_type]}
                        {o.table_number ? ` · T${o.table_number}` : ""}
                      </Badge>
                      {unseen && <Badge tone="chili">NEW</Badge>}
                      {o.status !== "PENDING" && <Badge>{STATUS_LABEL[o.status]}</Badge>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 font-body text-body-md">
                    <span className="text-text-primary">{o.customer_name}</span>
                    <a href={telHref(o.customer_phone)} className="flex items-center gap-1 text-primary">
                      <Icon name="call" size={16} /> {o.customer_phone}
                    </a>
                  </div>
                  {o.address && (
                    <p className="font-body text-body-sm text-text-secondary">
                      <Icon name="location_on" size={14} className="mr-1 inline text-primary-container" />
                      {o.address}
                      {o.area && `, ${o.area}`}
                      {o.landmark && ` (near ${o.landmark})`}
                    </p>
                  )}
                  {o.pickup_time && <p className="font-body text-body-sm text-amber-flame">Pickup at {formatTime(o.pickup_time)}</p>}

                  <ul className="flex flex-col gap-1 border-t border-border-subtle pt-2 font-body text-body-md text-text-primary">
                    {[...o.order_items]
                      .sort((a, b) => a.sort_order - b.sort_order)
                      .map((i, idx) => (
                        <li key={idx}>
                          <span className="font-semibold">{i.quantity}×</span> {i.item_name}{" "}
                          <span className="text-text-secondary">({i.variant_label})</span>
                          {i.add_ons.length > 0 && <span className="text-amber-flame"> + {i.add_ons.map((a) => a.name).join(", ")}</span>}
                          {i.notes && <span className="block pl-5 text-body-sm italic text-text-secondary">“{i.notes}”</span>}
                        </li>
                      ))}
                  </ul>
                  {o.notes && <p className="rounded-lg bg-amber-subtle px-3 py-2 font-body text-body-sm text-amber-flame">Note: {o.notes}</p>}
                  {o.cancel_reason && <p className="font-body text-body-sm text-chili-neon">Cancelled: {o.cancel_reason}</p>}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                    <span className="font-display text-headline-sm text-amber-flame">{formatRs(o.total)}</span>
                    <div className="flex gap-2">
                      {o.status !== "COMPLETED" && o.status !== "CANCELLED" && (
                        <button
                          type="button"
                          disabled={busy === o.id}
                          onClick={() => changeStatus(o, "CANCELLED")}
                          className="flex h-11 w-11 items-center justify-center rounded-lg text-text-secondary hover:bg-chili-subtle hover:text-chili-neon"
                          aria-label={`Cancel ${o.order_number}`}
                          title="Cancel order"
                        >
                          <Icon name="cancel" size={20} />
                        </button>
                      )}
                      {next && (
                        <button
                          type="button"
                          disabled={busy === o.id}
                          onClick={() => changeStatus(o, next)}
                          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 font-label text-label-lg text-on-primary-container disabled:opacity-50"
                        >
                          {busy === o.id ? "Saving…" : NEXT_LABEL[next]}
                          <Icon name="arrow_forward" size={18} />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
