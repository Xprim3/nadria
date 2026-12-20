import { ActiveOrderBanner } from "@/components/ordering/ActiveOrderBanner";
import { OrderingPublicDisabled } from "@/components/ordering/OrderingPublicDisabled";
import { OrderingStorefront } from "@/components/ordering/OrderingStorefront";
import { PublicSetupFallback } from "@/components/public/PublicSetupFallback";
import { hasAdminSession } from "@/lib/auth/admin-session";
import { loadOrderingStorefront } from "@/lib/data/ordering-storefront";
import { isPublicOrderingGateOpen } from "@/lib/ordering/public-ordering-gate";
import { getCspNonce } from "@/lib/security/nonce";
import type { Metadata } from "next";
import { connection } from "next/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Online bestellen",
  description:
    "Bestelle bei Pizzeria Adria zum Abholen oder zur Lieferung in Trier-Quint.",
  robots: { index: true, follow: true },
};

export default async function BestellenPage() {
  await connection();
  const cspNonce = await getCspNonce();

  const [data, isAdmin] = await Promise.all([
    loadOrderingStorefront(),
    hasAdminSession(),
  ]);
  if (!data) return <PublicSetupFallback />;

  const gateOpen = isPublicOrderingGateOpen(
    data.settings.ordering_enabled,
    isAdmin,
  );

  if (!gateOpen) {
    const phoneDisplay = data.restaurant.phone?.trim() || null;
    return (
      <>
        <ActiveOrderBanner />
        <OrderingPublicDisabled
          telHref={data.telHref}
          phoneDisplay={phoneDisplay}
        />
      </>
    );
  }

  const adminPreview =
    isAdmin && !data.settings.ordering_enabled;

  return (
    <OrderingStorefront
      data={data}
      showAdminPreviewBanner={adminPreview}
      cspNonce={cspNonce}
    />
  );
}