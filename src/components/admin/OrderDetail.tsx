"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { formatDateTime, formatRs, formatTime, nextStatus, ORDER_TYPE_LABEL, STATUS_LABEL, telHref, whatsappHref } from "@/lib/format";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { OrderStatus } from "@/lib/types";
import { type AdminOrder, NEXT_LABEL } from "./orders-shared";
import { Badge, btnDanger, btnPrimary, btnSecondary, Card } from "./ui";

type History = { status: OrderStatus; note: string | null; created_at: string; changed_by_name: string | null };

export function OrderDetail({
  order,
  history,
  cafe,
}: {
  order: AdminOrder;
  history: History[];
  cafe: { name: string; address: string | null; phones: string[] };
}) {
  const router = useRouter();
  const supabase = getBrowserClient();
  const [busy, setBusy] = useState(false);
  const [printMode, setPrintMode] = useState<"kitchen" | "receipt">("kitchen");
  const next = nextStatus(order.status, order.order_type);
  const items = [...order.order_items].sort((a, b) => a.sort_order - b.sort_order);
  const intlPhone = `92${order.customer_phone.slice(1)}`;

  useEffect(() => {
    if (!order.seen_at) void supabase.rpc("mark_order_seen", { p_order_id: order.id });
  }, [order.id, order.seen_at, supabase]);

  async function change(status: OrderStatus) {
    let note: string | null = null;
    if (status === "CANCELLED") {
      note = prompt("Reason for cancelling?");
      if (!note?.trim()) return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("update_order_status", { p_order_id: order.id, p_status: status, p_note: note });
    setBusy(false);
    if (error) alert(error.message);
    router.refresh();
  }

  function print(mode: "kitchen" | "receipt") {
    setPrintMode(mode);
    setTimeout(() => window.print(), 50);
  }

  return (
    <>
      <div className="no-print grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-label text-label-sm uppercase text-text-secondary">Order</p>
                <h1 className="font-display text-headline-xl text-text-primary">{order.order_number}</h1>
                <p className="font-body text-body-md text-text-secondary">
                  {formatDateTime(order.created_at)} · {order.source === "WEB" ? "Website" : order.source}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge tone={order.status === "CANCELLED" ? "chili" : order.status === "COMPLETED" ? "mint" : "amber"}>
                  {STATUS_LABEL[order.status]}
                </Badge>
                <Badge>{ORDER_TYPE_LABEL[order.order_type]}</Badge>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {next && (
                <button type="button" disabled={busy} onClick={() => change(next)} className={btnPrimary}>
                  {NEXT_LABEL[next]} <Icon name="arrow_forward" size={18} />
                </button>
              )}
              <button type="button" onClick={() => print("kitchen")} className={btnSecondary}>
                <Icon name="print" size={18} /> Kitchen ticket
              </button>
              <button type="button" onClick={() => print("receipt")} className={btnSecondary}>
                <Icon name="receipt_long" size={18} /> Customer receipt
              </button>
              {order.status !== "COMPLETED" && order.status !== "CANCELLED" && (
                <button type="button" disabled={busy} onClick={() => change("CANCELLED")} className={btnDanger}>
                  <Icon name="cancel" size={18} /> Cancel order
                </button>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-headline-sm text-text-primary">Items</h2>
            <ul className="flex flex-col divide-y divide-border-subtle">
              {items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3 py-2 font-body text-body-md">
                  <span className="text-text-primary">
                    <span className="font-semibold">{i.quantity}×</span> {i.item_name} <span className="text-text-secondary">({i.variant_label})</span>
                    {i.add_ons.map((a) => (
                      <span key={a.name} className="block pl-5 text-body-sm text-amber-flame">
                        + {a.name} ({formatRs(a.price)})
                      </span>
                    ))}
                    {i.notes && <span className="block pl-5 text-body-sm italic text-text-secondary">“{i.notes}”</span>}
                  </span>
                  <span className="shrink-0 text-text-primary">{formatRs(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 flex flex-col gap-1 border-t border-border-subtle pt-3 font-body text-body-md">
              <div className="flex justify-between text-text-secondary">
                <dt>Subtotal</dt>
                <dd>{formatRs(order.subtotal)}</dd>
              </div>
              {order.order_type === "DELIVERY" && (
                <div className="flex justify-between text-text-secondary">
                  <dt>Delivery fee</dt>
                  <dd>{formatRs(order.delivery_fee)}</dd>
                </div>
              )}
              <div className="flex justify-between font-display text-headline-sm text-text-primary">
                <dt>Total ({order.payment_method === "COD" ? "Cash on delivery" : "Pay at counter"})</dt>
                <dd>{formatRs(order.total)}</dd>
              </div>
              <div className="flex justify-between text-text-secondary">
                <dt>Payment</dt>
                <dd>{order.payment_status}</dd>
              </div>
            </dl>
            {order.notes && <p className="mt-3 rounded-lg bg-amber-subtle p-3 font-body text-body-md text-amber-flame">Order note: {order.notes}</p>}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-2 font-display text-headline-sm text-text-primary">Customer</h2>
            <p className="font-body text-body-lg text-text-primary">{order.customer_name}</p>
            <p className="font-body text-body-md text-text-secondary">{order.customer_phone}</p>
            {order.address && (
              <p className="mt-2 font-body text-body-md text-text-primary">
                {order.address}
                {order.area && `, ${order.area}`}
                {order.landmark && <span className="block text-text-secondary">Near {order.landmark}</span>}
              </p>
            )}
            {order.table_number && <p className="mt-2 font-body text-body-md text-text-primary">Table {order.table_number}</p>}
            {order.pickup_time && <p className="mt-2 font-body text-body-md text-amber-flame">Pickup at {formatTime(order.pickup_time)}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={telHref(order.customer_phone)} className={btnSecondary}>
                <Icon name="call" size={18} /> Call
              </a>
              <a
                href={whatsappHref(intlPhone, `Assalam-o-Alaikum ${order.customer_name}, this is ${cafe.name} about your order ${order.order_number}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-mint-glow px-4 font-label text-label-lg text-on-secondary-fixed"
              >
                <Icon name="chat" fill size={18} /> WhatsApp
              </a>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-headline-sm text-text-primary">Timeline</h2>
            <ol className="flex flex-col gap-3">
              {history.map((h, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${h.status === "CANCELLED" ? "bg-chili-neon" : "bg-mint-glow"}`} />
                  <div className="font-body text-body-sm">
                    <p className="font-label text-label-lg text-text-primary">{STATUS_LABEL[h.status]}</p>
                    <p className="text-text-secondary">
                      {formatTime(h.created_at)}
                      {h.changed_by_name ? ` · by ${h.changed_by_name}` : h.status === "PENDING" ? " · by customer" : ""}
                    </p>
                    {h.note && h.status !== "PENDING" && <p className="text-text-secondary">{h.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* --------- printable ticket (80 mm thermal printer) --------- */}
      <div className="print-only" style={{ fontFamily: "monospace", fontSize: 12, color: "#000", width: "74mm" }}>
        {printMode === "receipt" ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{cafe.name}</div>
            {cafe.address && <div>{cafe.address}</div>}
            <div>{cafe.phones.join(" · ")}</div>
            <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
          </div>
        ) : null}
        <div style={{ fontSize: printMode === "kitchen" ? 26 : 16, fontWeight: 800, textAlign: "center" }}>{order.order_number}</div>
        <div style={{ fontSize: printMode === "kitchen" ? 18 : 13, fontWeight: 700, textAlign: "center" }}>
          {ORDER_TYPE_LABEL[order.order_type].toUpperCase()}
          {order.table_number ? ` · TABLE ${order.table_number}` : ""}
        </div>
        <div style={{ textAlign: "center" }}>
          {formatDateTime(order.created_at)}
          {order.pickup_time ? ` · PICKUP ${formatTime(order.pickup_time)}` : ""}
        </div>
        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
        {items.map((i, idx) => (
          <div key={idx} style={{ marginBottom: 4, fontSize: printMode === "kitchen" ? 15 : 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <b>
                {i.quantity} x {i.item_name} ({i.variant_label})
              </b>
              {printMode === "receipt" && <span>{i.line_total}</span>}
            </div>
            {i.add_ons.map((a) => (
              <div key={a.name}>&nbsp;&nbsp;+ {a.name}</div>
            ))}
            {i.notes && <div>&nbsp;&nbsp;** {i.notes}</div>}
          </div>
        ))}
        {order.notes && (
          <>
            <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
            <div style={{ fontWeight: 700 }}>NOTE: {order.notes}</div>
          </>
        )}
        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
        {printMode === "receipt" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span>
              <span>{formatRs(order.subtotal)}</span>
            </div>
            {order.delivery_fee > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Delivery</span>
                <span>{formatRs(order.delivery_fee)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800 }}>
              <span>TOTAL</span>
              <span>{formatRs(order.total)}</span>
            </div>
            <div>{order.payment_method === "COD" ? "Cash on delivery" : "Pay at counter"}</div>
          </>
        )}
        <div>
          {order.customer_name} · {order.customer_phone}
        </div>
        {order.address && (
          <div>
            {order.address}
            {order.area ? `, ${order.area}` : ""}
            {order.landmark ? ` (near ${order.landmark})` : ""}
          </div>
        )}
        {printMode === "receipt" && <div style={{ textAlign: "center", marginTop: 8 }}>Thank you! Premium Dining Experience</div>}
      </div>
    </>
  );
}
