import { OrdersBoard } from "@/components/admin/OrdersBoard";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  await getAdminClient();
  return <OrdersBoard />;
}