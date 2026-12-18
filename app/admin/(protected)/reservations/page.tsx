import { ReservationsBoard } from "@/components/admin/ReservationsBoard";

export const metadata = { title: "Reservations" };

export default function AdminReservationsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <ReservationsBoard />
    </div>
  );
}