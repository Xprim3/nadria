import { HoursManager } from "@/components/admin/HoursManager";
import { getOpeningHours } from "@/lib/admin/data";

export const metadata = { title: "Hours" };
export const dynamic = "force-dynamic";

export default async function AdminHoursPage() {
  const { hours } = await getOpeningHours();
  return <HoursManager hours={hours} />;
}
