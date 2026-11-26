import { LiveOrders } from "@/components/admin/LiveOrders";
import { PageHeader } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Live orders" };

export default async function OrdersPage() {
  await requireStaff();
  return (
    <>
      <PageHeader
        crumb="Kitchen"
        title="Live Orders"
        description="New orders appear here instantly. Tap the red button to move an order to its next step. The customer's tracking page updates automatically."
      />
      <LiveOrders />
    </>
  );
}
