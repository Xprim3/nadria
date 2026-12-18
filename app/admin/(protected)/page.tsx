import Link from "next/link";
import {
  AdminDividedList,
  AdminDividedListItem,
  AdminPageHeader,
  AdminSection,
  AdminStatStrip,
  AdminStatusPill,
} from "@/components/admin/AdminUi";
import { IconChevronRight } from "@/components/admin/icons";
import { formatPriceCents } from "@/lib/format";
import { getDashboardData } from "@/lib/admin/data";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const { restaurant, stats, orderingSettings } = await getDashboardData();

  const storeOnline = orderingSettings.ordering_enabled;
  const hoursOk = stats.missingHours === 0;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Dashboard"
        description={`Signed in to ${restaurant.name}. Changes publish to the live site when you save.`}
      />

      <AdminSection title="Store status">
        <div className="flex flex-wrap gap-2">
          <AdminStatusPill
            variant={storeOnline ? "confirmed" : "neutral"}
            label={storeOnline ? "Online ordering on" : "Online ordering off"}
          />
          <AdminStatusPill
            variant={orderingSettings.pickup_enabled ? "confirmed" : "neutral"}
            label={orderingSettings.pickup_enabled ? "Pickup on" : "Pickup off"}
          />
          <AdminStatusPill
            variant={orderingSettings.delivery_enabled ? "confirmed" : "neutral"}
            label={orderingSettings.delivery_enabled ? "Delivery on" : "Delivery off"}
          />
        </div>
        <p className="mt-3 text-sm text-[#57534e]">
          <Link href="/admin/delivery" className="font-medium text-[#6e1919] underline-offset-2 hover:underline">
            Delivery & ordering settings
          </Link>{" "}
          control pickup, delivery zones, and the public pause message.
        </p>
      </AdminSection>

      <AdminStatStrip
        items={[
          {
            label: "Pending orders",
            value: stats.pendingOrders,
          },
          {
            label: "Pending reservations",
            value: stats.pendingReservations,
          },
          {
            label: "Today's orders",
            value: stats.todayOrders,
          },
          {
            label: "Today's revenue",
            value: formatPriceCents(stats.todayRevenueCents),
          },
        ]}
      />

      <AdminSection title="Needs attention">
        <AdminDividedList>
          {stats.pendingOrders > 0 ? (
            <AdminDividedListItem>
              <QuickRow
                href="/admin/orders"
                title={`${stats.pendingOrders} pending order${stats.pendingOrders === 1 ? "" : "s"}`}
                description="Open the live board and confirm prep times."
              />
            </AdminDividedListItem>
          ) : null}
          {stats.pendingReservations > 0 ? (
            <AdminDividedListItem>
              <QuickRow
                href="/admin/reservations"
                title={`${stats.pendingReservations} pending reservation${stats.pendingReservations === 1 ? "" : "s"}`}
                description="Confirm or decline table requests."
              />
            </AdminDividedListItem>
          ) : null}
          {stats.pendingOrders === 0 && stats.pendingReservations === 0 ? (
            <AdminDividedListItem>
              <p className="text-sm text-[#57534e]">
                Nothing waiting in the queue. New orders and reservations appear here automatically.
              </p>
            </AdminDividedListItem>
          ) : null}
        </AdminDividedList>
      </AdminSection>

      <AdminSection title="Storefront health">
        <dl className="grid gap-4 sm:grid-cols-2">
          <HealthRow
            label="Opening hours"
            value={hoursOk ? "7 days set" : `${stats.missingHours} days missing`}
            ok={hoursOk}
            href="/admin/hours"
          />
          <HealthRow
            label="Delivery zones"
            value={`${stats.activeDeliveryZones} active`}
            ok={stats.activeDeliveryZones > 0 || !orderingSettings.delivery_enabled}
            href="/admin/delivery"
          />
          <HealthRow
            label="Menu items"
            value={String(stats.menuItems)}
            ok={stats.menuItems > 0}
            href="/admin/menu"
          />
          <HealthRow
            label="Active notices"
            value={String(stats.activeNotices)}
            ok
            href="/admin/notices"
          />
        </dl>
      </AdminSection>
    </div>
  );
}

function QuickRow({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 touch-manipulation"
    >
      <div>
        <p className="font-semibold text-[#1c1917]">{title}</p>
        <p className="text-sm text-[#57534e]">{description}</p>
      </div>
      <IconChevronRight className="h-5 w-5 shrink-0 text-stone-300 transition group-hover:text-[#6e1919]" />
    </Link>
  );
}

function HealthRow({
  label,
  value,
  ok,
  href,
}: {
  label: string;
  value: string;
  ok: boolean;
  href: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <dt className="text-sm font-medium text-[#57534e]">{label}</dt>
        <dd className="mt-0.5 text-base font-semibold tabular-nums text-[#1c1917]">
          {value}
        </dd>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <AdminStatusPill variant={ok ? "confirmed" : "pending"} label={ok ? "OK" : "Review"} />
        <Link href={href} className="text-xs font-semibold text-[#6e1919] hover:underline">
          Open
        </Link>
      </div>
    </div>
  );
}