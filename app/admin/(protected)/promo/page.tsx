import { PromoManager } from "@/components/admin/PromoManager";
import { getPromoPosters, getRestaurant } from "@/lib/admin/data";
export const metadata = { title: "Promo" };
export const dynamic = "force-dynamic";
export default async function AdminPromoPage() {
  const restaurant = await getRestaurant();
  return (
    <PromoManager
      posters={await getPromoPosters(restaurant)}
      fallback={
        restaurant.promo_modal_enabled ? restaurant.promoModalImageUrl : null
      }
    />
  );
}
