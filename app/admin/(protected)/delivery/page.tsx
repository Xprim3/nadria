import { DeliveryManager } from "@/components/admin/DeliveryManager";
import { getDeliveryZones, getOrderingSettings } from "@/lib/admin/data";
export const metadata = { title: "Delivery & ordering" };
export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  const [zones, settings] = await Promise.all([
    getDeliveryZones(),
    getOrderingSettings(),
  ]);
  return <DeliveryManager zones={zones} settings={settings} />;
}
