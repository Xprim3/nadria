import { notFound } from "next/navigation";
import { PromoModalTestClient } from "./PromoModalTestClient";

type PageProps = {
  searchParams: Promise<{ count?: string }>;
};

export default async function PromoModalTestPage({ searchParams }: PageProps) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.PROMO_MODAL_TEST_HARNESS !== "1"
  ) {
    notFound();
  }

  const params = await searchParams;
  const count = Math.min(
    3,
    Math.max(1, Number.parseInt(params.count ?? "3", 10) || 3),
  );

  return <PromoModalTestClient count={count} />;
}