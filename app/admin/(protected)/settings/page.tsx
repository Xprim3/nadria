import { SettingsManager } from "@/components/admin/SettingsManager";
import { getRestaurant } from "@/lib/admin/data";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  return <SettingsManager restaurant={await getRestaurant()} />;
}
