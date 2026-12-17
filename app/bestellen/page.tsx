import Link from "next/link";
import { OrderingStorefront } from "@/components/ordering/OrderingStorefront";
import { PublicSetupFallback } from "@/components/public/PublicSetupFallback";
import { loadOrderingStorefront } from "@/lib/data/ordering-storefront";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Online bestellen",
  description:
    "Bestelle bei Pizzeria Adria zum Abholen oder zur Lieferung in Trier-Quint.",
  robots: { index: true, follow: true },
};

export default async function BestellenPage() {
  const data = await loadOrderingStorefront();
  if (!data) return <PublicSetupFallback />;

  if (!data.settings.ordering_enabled) {
    const phone = data.restaurant.phone;
    const telHref = data.telHref;
    return (
      <div className="flex min-h-svh flex-col items-center justify-center bg-[#faf7f2] px-4 py-16 text-center text-stone-900">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-800">
          Online-Bestellung
        </p>
        <h1 className="mt-4 font-serif text-4xl font-medium text-stone-950">
          Derzeit nicht verfügbar
        </h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-stone-600">
          {data.settings.pause_message?.trim() ||
            "Die Online-Bestellung ist gerade pausiert. Du erreichst uns weiterhin telefonisch für Abholung und Lieferung."}
        </p>
        {telHref && phone ? (
          <a
            href={telHref}
            className="mt-8 inline-flex rounded-full bg-red-900 px-6 py-3 font-semibold text-amber-50"
          >
            {phone}
          </a>
        ) : null}
        <Link href="/" className="mt-6 text-sm font-medium text-red-900 underline">
          Zur Startseite
        </Link>
      </div>
    );
  }

  return <OrderingStorefront data={data} />;
}