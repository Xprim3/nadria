import { RestaurantProvider } from "@/components/admin/RestaurantProfile";
import { restaurantProfile } from "@/lib/restaurant-profile";
import { getRestaurant } from "@/lib/admin/data";
import { PosBoard } from "@/components/admin/PosBoard";

export const metadata = {
  title: "Live POS",
  robots: { index: false, follow: false },
};

export default async function AdminPosPage() {
  return (
    <RestaurantProvider value={restaurantProfile(await getRestaurant())}>
      <PosBoard />
    </RestaurantProvider>
  );
}
