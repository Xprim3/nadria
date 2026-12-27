import { HeroSection } from "@/components/public/HeroSection";
import { PromoModal } from "@/components/public/PromoModal";
import { SiteHeader } from "@/components/public/SiteHeader";
import { homepageLabRestaurant } from "@/lib/dev/homepage-lab-fixture";
import { LIVE_PROMO_TEST_POSTERS } from "@/lib/promo-test-fixtures";
import { notFound } from "next/navigation";

/** Dev-only: full public header + hero + promo for layout QA without a database. */
export default function HomepageLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="flex min-h-svh flex-col" id="top">
      <SiteHeader restaurantName={homepageLabRestaurant.name} orderingEnabled />
      <HeroSection
        restaurant={homepageLabRestaurant}
        gallery={[]}
        orderingEnabled
      />
      <PromoModal posters={LIVE_PROMO_TEST_POSTERS} />
    </div>
  );
}