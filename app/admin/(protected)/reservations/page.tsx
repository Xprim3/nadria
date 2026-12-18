import { ReservationsBoard } from "@/components/admin/ReservationsBoard";
import { getAdminClient } from "@/lib/admin/data";

export const metadata = { title: "Reservations" };

export default async function AdminReservationsPage() {
  await getAdminClient();
  return <ReservationsBoard />;
}