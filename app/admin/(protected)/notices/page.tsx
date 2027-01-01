import { NoticesManager } from "@/components/admin/NoticesManager";
import { getNotices, getRestaurant } from "@/lib/admin/data";
export const metadata = { title: "Notices" };
export const dynamic = "force-dynamic";
export default async function AdminNoticesPage() {
  const restaurant = await getRestaurant();
  return (
    <NoticesManager
      notices={await getNotices(restaurant)}
      enabled={restaurant.show_notices}
    />
  );
}
