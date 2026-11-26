import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/admin/OrderDetail";
import { type AdminOrder, ORDER_SELECT } from "@/components/admin/orders-shared";
import { Icon } from "@/components/Icon";
import { requireStaff } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types";

export const metadata = { title: "Order" };

export default async function OrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  // Orders are never cached: status must always be live.
  const [, { id }] = await Promise.all([requireStaff(), params]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSessionClient();

  const [{ data: order }, { data: history }, { data: staff }, { data: settings }] = await Promise.all([
    supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle(),
    supabase.from("order_status_history").select("status, note, created_at, changed_by").eq("order_id", id).order("created_at"),
    supabase.from("staff_members").select("user_id, name"),
    supabase.from("settings").select("cafe_name, address, phones").maybeSingle(),
  ]);
  if (!order) notFound();
  const names = new Map((staff ?? []).map((s) => [s.user_id as string, s.name as string]));

  return (
    <>
      <Link href="/admin/orders" className="no-print mb-4 inline-flex min-h-11 items-center gap-1 font-label text-label-lg text-text-secondary hover:text-text-primary">
        <Icon name="arrow_back" size={18} /> Live orders
      </Link>
      <OrderDetail
        order={order as unknown as AdminOrder}
        history={(history ?? []).map((h) => ({
          status: h.status as OrderStatus,
          note: h.note as string | null,
          created_at: h.created_at as string,
          changed_by_name: h.changed_by ? (names.get(h.changed_by as string) ?? "staff") : null,
        }))}
        cafe={{ name: settings?.cafe_name ?? "Spices Cafe", address: settings?.address ?? null, phones: settings?.phones ?? [] }}
      />
    </>
  );
}
