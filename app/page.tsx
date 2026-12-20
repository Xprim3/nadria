import { ActiveOrderBanner } from "@/components/ordering/ActiveOrderBanner";
import { BackToTopButton } from "@/components/public/BackToTopButton";
import { ContactSection } from "@/components/public/ContactSection";
import { FeaturedSection } from "@/components/public/FeaturedSection";
import { GallerySection } from "@/components/public/GallerySection";
import { HeroSection } from "@/components/public/HeroSection";
import { MobileCtaBar } from "@/components/public/MobileCtaBar";
import { NoticesStrip } from "@/components/public/NoticesStrip";
import { PromoModal } from "@/components/public/PromoModal";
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
import { loadPublicSeo } from "@/lib/data/public-seo";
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
    <div className="flex min-h-svh flex-col pb-20 sm:pb-0" id="top">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(ldJson) }}
      />
      <SiteHeader restaurantName={restaurant.name} />
      <ActiveOrderBanner />
      <div className="relative">
        <HeroSection restaurant={restaurant} gallery={data.gallery} />
      </div>
      {restaurant.show_notices ? <NoticesStrip notices={data.notices} /> : null}
      <main className="flex-1">
        <StorySection restaurant={restaurant} />
        <GallerySection items={data.gallery} />
        <FeaturedSection items={data.featuredItems} />
        <ReservationDeliverySection
          telHref={data.telHref}
          hours={data.hours}
          slotIntervalMinutes={data.slotIntervalMinutes}
          restaurant={mapOrderingReservationRestaurant(
            data.restaurant,
            data.gallery,
          )}
          restaurantMenuHref={restaurantMenuHref}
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
      <MobileCtaBar
        telHref={data.telHref}
        directionsUrl={data.directionsUrl}
        orderingEnabled={orderingEnabled}
      />
      <BackToTopButton />
      <PromoModal posters={data.promoPosters} />
    </div>
  );
}
