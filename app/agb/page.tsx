import { loadRestaurantLegal } from "@/lib/data/public-site";
import { loadPublicSeo } from "@/lib/data/public-seo";
import { defaultAgbBodyForPage } from "@/lib/public/default-agb-content";
import Link from "next/link";
import type { Metadata } from "next";


export async function generateMetadata(): Promise<Metadata> {
  const seo = await loadPublicSeo();
  return {
    title: "AGB",
    description: `Allgemeine Geschäftsbedingungen – ${seo?.name ?? "Restaurant"}`,
  };
}

export default async function AgbPage() {
  const legal = await loadRestaurantLegal();
  const name = legal?.name ?? "Restaurant";
  const body = legal?.agb_content?.trim() || defaultAgbBodyForPage();

  return (
    <div className="min-h-svh bg-public-dark-surface text-luxury-cream">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="text-sm font-medium text-luxury-gold transition hover:text-luxury-cream hover:underline"
        >
          ← Zurück zur Startseite
        </Link>
      </div>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-serif text-4xl text-luxury-cream">
          Allgemeine Geschäftsbedingungen
        </h1>
        <p className="mt-1 text-luxury-cream/65">{name}</p>
        <div className="mt-8">
          <p className="whitespace-pre-wrap text-base leading-relaxed text-luxury-cream/80">
            {body}
          </p>
        </div>
      </article>
    </div>
  );
}