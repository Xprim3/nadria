import { RestaurantProvider } from "@/components/admin/RestaurantProfile";
import { restaurantProfile } from "@/lib/restaurant-profile";
import { getRestaurant } from "@/lib/admin/data";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RestaurantProvider value={restaurantProfile(await getRestaurant())}>
      <AdminShell>{children}</AdminShell>
    </RestaurantProvider>
  );
}
