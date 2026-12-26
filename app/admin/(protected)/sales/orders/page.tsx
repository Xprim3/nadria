import { SalesOrdersHistory } from "@/components/admin/sales/SalesOrdersHistory";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = { title: "Orders history" };

export default async function AdminSalesOrdersPage() {
  await getAdminClient();
  return <SalesOrdersHistory />;
}