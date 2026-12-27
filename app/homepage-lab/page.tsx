import { ContactSection } from "@/components/public/ContactSection";
import { DishSliderSection } from "@/components/public/DishSliderSection";
import { GallerySection } from "@/components/public/GallerySection";
import { HeroSection } from "@/components/public/HeroSection";
import { MarqueeBand } from "@/components/public/MarqueeBand";
import { MenuCategoriesSection } from "@/components/public/MenuCategoriesSection";
import { PromoModal } from "@/components/public/PromoModal";
import {
  DeliveryOrderingSection,
  HomeReservationSection,
  RestaurantMenuSection,
} from "@/components/public/ReservationDeliverySection";
import { ReviewsSection } from "@/components/public/ReviewsSection";
import { SignatureDishesSection } from "@/components/public/SignatureDishesSection";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { StorySection } from "@/components/public/StorySection";
import { VisitPathsSection } from "@/components/public/VisitPathsSection";
import {
  homepageLabGallery,
  homepageLabGoogleSummary,
  homepageLabHoursByDay,
  homepageLabReservationRestaurant,
  homepageLabRestaurant,
} from "@/lib/dev/homepage-lab-fixture";
import { LIVE_PROMO_TEST_POSTERS } from "@/lib/promo-test-fixtures";
import {
  galleryDishesForHomepage,
  menuCategoryCards,
} from "@/lib/public/homepage-showcase";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

/** Dev-only: full public homepage layout for visual QA without a database. */
export default function HomepageLabPage() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_HOMEPAGE_LAB !== "1") {
    notFound();
  }

  const restaurantMenuHref = "/menus/dine-in-menu.pdf";
  const showcaseDishes = galleryDishesForHomepage(homepageLabGallery);
  const categories = menuCategoryCards(restaurantMenuHref, homepageLabGallery);

  return (
    <div className="flex min-h-svh flex-col bg-transparent" id="top">
      <SiteHeader restaurantName={homepageLabRestaurant.name} orderingEnabled />
      <HeroSection
        restaurant={homepageLabRestaurant}
        gallery={homepageLabGallery}
        orderingEnabled
      />
      <main className="flex-1">
        <StorySection restaurant={homepageLabRestaurant} />
        <DishSliderSection dishes={showcaseDishes} unoptimizedImages />
        <GallerySection items={homepageLabGallery} unoptimizedImages />
        <MarqueeBand />
        <RestaurantMenuSection restaurantMenuHref={restaurantMenuHref} />
        <MenuCategoriesSection categories={categories} />
        <SignatureDishesSection dishes={showcaseDishes} />
        <DeliveryOrderingSection telHref="tel:+496519664588" orderingEnabled />
        <VisitPathsSection orderingEnabled />
        <HomeReservationSection
          telHref="tel:+496519664588"
          hours={[]}
          slotIntervalMinutes={30}
          restaurant={homepageLabReservationRestaurant}
        />
        <ReviewsSection
          restaurant={homepageLabRestaurant}
          reviews={[]}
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
  );
}