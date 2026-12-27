import { BackToTopButton } from "@/components/public/BackToTopButton";
import { ContactSection } from "@/components/public/ContactSection";
import { DishSliderSection } from "@/components/public/DishSliderSection";
import { FeaturedSection } from "@/components/public/FeaturedSection";
import { GallerySection } from "@/components/public/GallerySection";
import { HeroSection } from "@/components/public/HeroSection";
import { MarqueeBand } from "@/components/public/MarqueeBand";
import { MenuCategoriesSection } from "@/components/public/MenuCategoriesSection";
import { NoticesStrip } from "@/components/public/NoticesStrip";
import { PromoModal } from "@/components/public/PromoModal";
import { PublicSetupFallback } from "@/components/public/PublicSetupFallback";
import {
  DeliveryOrderingSection,
  HomeReservationSection,
  RestaurantMenuSection,
} from "@/components/public/ReservationDeliverySection";
import { VisitPathsSection } from "@/components/public/VisitPathsSection";
import { ReviewsSection } from "@/components/public/ReviewsSection";
import { SignatureDishesSection } from "@/components/public/SignatureDishesSection";
import { SiteFooter } from "@/components/public/SiteFooter";
import { SiteHeader } from "@/components/public/SiteHeader";
import { StorySection } from "@/components/public/StorySection";
import {
  loadOrderingEnabledFlag,
  mapOrderingReservationRestaurant,
} from "@/lib/data/ordering-storefront";
import { loadPublicSiteData } from "@/lib/data/public-site";
import { getMenuPdfUrl } from "@/lib/storage/public-urls";
import { loadPublicSeo } from "@/lib/data/public-seo";
import {
  galleryDishesForHomepage,
  menuCategoryCards,
} from "@/lib/public/homepage-showcase";
import { getCspNonce } from "@/lib/security/nonce";
import { getSiteUrl } from "@/lib/seo";
import { serializeJsonLd } from "@/lib/seo/serialize-json-ld";
import type { Metadata } from "next";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await loadPublicSeo();
  const siteUrl = getSiteUrl();
  const name = seo?.name ?? "Pizzeria Adria";
  const description =
    seo?.tagline?.trim() ||
    "Authentische italienische Küche in Trier-Quint mit Pizza, Pasta und Antipasti. Öffnungszeiten, Speisekarte, Reservierung und Kontakt auf einen Blick.";
  const pageTitle = `${name} in Trier-Quint | Italienisches Restaurant`;
  return {
    title: pageTitle,
    description,
    keywords: [
      "Pizzeria Trier",
      "Restaurant Trier-Quint",
      "Italienisches Essen Trier",
      "Pizza und Pasta Trier",
      "Pizzeria Adria",
    ],
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      url: siteUrl,
      title: pageTitle,
      description,
      locale: "de_DE",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
      images: ["/twitter-image"],
    },
  };
}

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
  const categories = menuCategoryCards(restaurantMenuHref, data.gallery);

  const ldJson = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: restaurant.name,
    description: restaurant.tagline || undefined,
    image: `${getSiteUrl()}/opengraph-image`,
    url: getSiteUrl(),
    telephone: restaurant.phone || undefined,
    email: restaurant.email || undefined,
    servesCuisine: "Italian",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: restaurant.address_line || undefined,
      postalCode: restaurant.postal_code || undefined,
      addressLocality: restaurant.city || undefined,
      addressCountry: restaurant.country || "DE",
    },
    sameAs: [restaurant.social_instagram, restaurant.social_facebook].filter(Boolean),
  };

  return (
    <div className="flex min-h-svh flex-col bg-transparent" id="top">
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
        <StorySection restaurant={restaurant} />
        <DishSliderSection dishes={showcaseDishes} />
        <GallerySection items={data.gallery} />
        <MarqueeBand />
        <RestaurantMenuSection restaurantMenuHref={restaurantMenuHref} />
        <MenuCategoriesSection categories={categories} />
        <SignatureDishesSection dishes={showcaseDishes} />
        <FeaturedSection items={data.featuredItems} />
        <DeliveryOrderingSection telHref={data.telHref} orderingEnabled={orderingEnabled} />
        <VisitPathsSection orderingEnabled={orderingEnabled} />
        <HomeReservationSection
          telHref={data.telHref}
          hours={data.hours}
          slotIntervalMinutes={data.slotIntervalMinutes}
          restaurant={mapOrderingReservationRestaurant(data.restaurant, data.gallery)}
        />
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
  );
}