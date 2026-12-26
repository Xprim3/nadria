import { SalesDashboard } from "@/components/admin/sales/SalesDashboard";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = { title: "Sales dashboard" };

export default async function AdminSalesDashboardPage() {
  await getAdminClient();
  return <SalesDashboard />;
}