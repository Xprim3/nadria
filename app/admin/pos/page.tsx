import { PosBoard } from "@/components/admin/PosBoard";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = {
  title: "Live Order POS",
  robots: { index: false, follow: false },
};

export default async function AdminPosPage() {
  await getAdminClient();
  return <PosBoard />;
}