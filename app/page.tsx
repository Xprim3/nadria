import { publicMetadata } from "@/lib/seo/public-pages";
import { BackToTopButton } from "@/components/public/BackToTopButton";
import { ContactSection } from "@/components/public/ContactSection";
import { DishSliderSection } from "@/components/public/DishSliderSection";
import { FeaturedSection } from "@/components/public/FeaturedSection";
import { HeroSection } from "@/components/public/HeroSection";
import { HomeScrollRestoration } from "@/components/public/HomeScrollRestoration";
import { KitchenCinematicParallaxSection } from "@/components/public/KitchenCinematicParallaxSection";
import { MarqueeBand } from "@/components/public/MarqueeBand";
import { NoticesStrip } from "@/components/public/NoticesStrip";
import { PromoModal } from "@/components/public/PromoModal";
import { PublicReservationModalHost } from "@/components/public/PublicReservationModalHost";
import { PublicSetupFallback } from "@/components/public/PublicSetupFallback";
import { ReservationDeliverySection } from "@/components/public/ReservationDeliverySection";
import { ReviewsSection } from "@/components/public/ReviewsSection";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { StorySection } from "@/components/public/StorySection";
import {
  loadOrderingEnabledFlag,
  mapOrderingReservationRestaurant,
} from "@/lib/data/ordering-storefront";
import { loadPublicSiteData } from "@/lib/data/public-site";
import { getMenuPdfUrl } from "@/lib/storage/public-urls";
import { galleryDishesForHomepage } from "@/lib/public/homepage-showcase";
import { getCspNonce } from "@/lib/security/nonce";
import { restaurantSchema } from "@/lib/seo/restaurant";
import { serializeJsonLd } from "@/lib/seo/serialize-json-ld";
import type { Metadata } from "next";
import { connection } from "next/server";

export const metadata: Metadata = publicMetadata("/");

export default async function Home() {
  await connection();
  const nonce = await getCspNonce();

  const [data, orderingEnabled] = await Promise.all([
    loadPublicSiteData(),
    loadOrderingEnabledFlag(),
  ]);

  if (!data) {
    return <PublicSetupFallback />;
  }

  const { restaurant } = data;
  const restaurantMenuHref = getMenuPdfUrl("dineIn");
  const menuItems = data.menuCategories.flatMap((category) => category.items);
  const showcaseDishes = galleryDishesForHomepage(data.gallery, menuItems);
  const reservationRestaurant = mapOrderingReservationRestaurant(
    data.restaurant,
    data.gallery,
  );

  const ldJson = restaurantSchema(data, restaurantMenuHref, orderingEnabled);

  return (
    <PublicReservationModalHost
      telHref={data.telHref}
      hours={data.hours}
      slotIntervalMinutes={data.slotIntervalMinutes}
      restaurant={reservationRestaurant}
    >
      <div className="flex min-h-svh flex-col bg-transparent" id="top">
        <HomeScrollRestoration nonce={nonce} />
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(ldJson) }}
        />
        <SiteHeader restaurantName={restaurant.name} orderingEnabled={orderingEnabled} />
        <HeroSection
          restaurant={restaurant}
          gallery={data.gallery}
          orderingEnabled={orderingEnabled}
        />
        {restaurant.show_notices ? <NoticesStrip notices={data.notices} /> : null}
        <main className="flex-1">
          <StorySection restaurant={restaurant} gallery={data.gallery} />
          <DishSliderSection dishes={showcaseDishes} />
          <MarqueeBand />
          <KitchenCinematicParallaxSection />
          <ReservationDeliverySection restaurantMenuHref={restaurantMenuHref}
            telHref={data.telHref}
            orderingEnabled={orderingEnabled}
          />
          <FeaturedSection items={data.featuredItems} />
          <ReviewsSection
            restaurant={restaurant}
            reviews={data.reviews}
            googleReviewSummary={data.googleReviewSummary}
          />
          <ContactSection
            restaurant={restaurant}
            hoursByDay={data.hoursByDay}
            telHref={data.telHref}
            mailtoHref={data.mailtoHref}
          />
        </main>
        <SiteFooter
          restaurant={restaurant}
          telHref={data.telHref}
          mailtoHref={data.mailtoHref}
        />
        <BackToTopButton />
        <PromoModal posters={data.promoPosters} />
      </div>
    </PublicReservationModalHost>
  );
}