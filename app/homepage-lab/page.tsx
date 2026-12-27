import { ContactSection } from "@/components/public/ContactSection";
import { DishSliderSection } from "@/components/public/DishSliderSection";
import { HeroSection } from "@/components/public/HeroSection";
import { HomeScrollRestoration } from "@/components/public/HomeScrollRestoration";
import { KitchenCinematicParallaxSection } from "@/components/public/KitchenCinematicParallaxSection";
import { MarqueeBand } from "@/components/public/MarqueeBand";
import { PromoModal } from "@/components/public/PromoModal";
import { PublicReservationModalHost } from "@/components/public/PublicReservationModalHost";
import {
  DeliveryOrderingSection,
  HomeReservationPromoSection,
  RestaurantMenuSection,
} from "@/components/public/ReservationDeliverySection";
import { ReviewsSection } from "@/components/public/ReviewsSection";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { StorySection } from "@/components/public/StorySection";
import {
  homepageLabGallery,
  homepageLabGoogleSummary,
  homepageLabHoursByDay,
  homepageLabReservationRestaurant,
  homepageLabRestaurant,
  homepageLabReviews,
} from "@/lib/dev/homepage-lab-fixture";
import { LIVE_PROMO_TEST_POSTERS } from "@/lib/promo-test-fixtures";
import { galleryDishesForHomepage } from "@/lib/public/homepage-showcase";
import { getCspNonce } from "@/lib/security/nonce";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/** Dev-only: full public homepage layout for visual QA without a database. */
export default async function HomepageLabPage() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_HOMEPAGE_LAB !== "1") {
    notFound();
  }

  const nonce = await getCspNonce();
  const restaurantMenuHref = "/menus/dine-in-menu.pdf";
  const showcaseDishes = galleryDishesForHomepage(homepageLabGallery);

  return (
    <PublicReservationModalHost
      telHref="tel:+496519664588"
      hours={[]}
      slotIntervalMinutes={30}
      restaurant={homepageLabReservationRestaurant}
    >
      <div className="flex min-h-svh flex-col bg-transparent" id="top">
        <HomeScrollRestoration nonce={nonce} />
        <SiteHeader restaurantName={homepageLabRestaurant.name} orderingEnabled />
        <HeroSection
          restaurant={homepageLabRestaurant}
          gallery={homepageLabGallery}
          orderingEnabled
        />
        <main className="flex-1">
          <StorySection restaurant={homepageLabRestaurant} />
          <DishSliderSection dishes={showcaseDishes} unoptimizedImages />
          <MarqueeBand />
          <KitchenCinematicParallaxSection />
          <RestaurantMenuSection restaurantMenuHref={restaurantMenuHref} />
          <DeliveryOrderingSection telHref="tel:+496519664588" orderingEnabled />
          <HomeReservationPromoSection telHref="tel:+496519664588" />
          <ReviewsSection
            restaurant={homepageLabRestaurant}
            reviews={homepageLabReviews}
            googleReviewSummary={homepageLabGoogleSummary}
          />
          <ContactSection
            restaurant={homepageLabRestaurant}
            hoursByDay={homepageLabHoursByDay}
            telHref="tel:+496519664588"
            mailtoHref="mailto:pizzeria@adriatrier.de"
          />
        </main>
        <SiteFooter
          restaurant={homepageLabRestaurant}
          telHref="tel:+496519664588"
          mailtoHref="mailto:pizzeria@adriatrier.de"
        />
        <PromoModal posters={LIVE_PROMO_TEST_POSTERS} />
      </div>
    </PublicReservationModalHost>
  );
}