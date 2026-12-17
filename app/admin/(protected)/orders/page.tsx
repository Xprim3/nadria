import { OrdersBoard } from "@/components/admin/OrdersBoard";
import { AdminPageHeader } from "@/components/admin/AdminUi";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  await getAdminClient();
  return (
    <div>
      <AdminPageHeader
        title="Live orders"
        description="Monitor incoming orders, confirm prep times, and hand off tickets to the kitchen."
      />
      <OrdersBoard />
    </div>
  );
}