import { OrderTrackingView } from "@/components/ordering/OrderTrackingView";
import { loadOrderingOpenStatus } from "@/lib/data/ordering-storefront";
import type { Metadata } from "next";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Bestellstatus",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

export default async function BestellungTrackingPage({ params }: Props) {
  await connection();
  const { token } = await params;
  const openStatus = await loadOrderingOpenStatus();

  return <OrderTrackingView token={token} openStatus={openStatus} />;
}