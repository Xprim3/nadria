import { OrderTrackingView } from "@/components/ordering/OrderTrackingView";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bestellstatus",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ token: string }> };

export default async function BestellungTrackingPage({ params }: Props) {
  const { token } = await params;
  return (
    <div className="min-h-svh bg-[#faf7f2] text-stone-900">
      <OrderTrackingView token={token} />
    </div>
  );
}