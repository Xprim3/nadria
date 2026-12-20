import Link from "next/link";
import {
  AdminDividedList,
  AdminDividedListItem,
  AdminOrderStatusPill,
  AdminPageHeader,
  AdminReservationStatusPill,
  AdminSection,
  AdminStatStrip,
  AdminStatusPill,
  AdminTable,
} from "@/components/admin/AdminUi";
import { IconChevronRight } from "@/components/admin/icons";
import { formatPriceCents } from "@/lib/format";
import { getDashboardData } from "@/lib/admin/data";
import type { OrderStatus } from "@/lib/ordering/types";
import type { ReservationStatus } from "@/lib/reservations/types";

export const metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

function formatOrderTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Europe/Berlin",
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default async function AdminDashboardPage() {
  const { restaurant, stats, orderingSettings, recentOrders, recentReservations } =
    await getDashboardData();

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
        <p className="mt-3 text-admin-body text-ink-muted">
          <Link
            href="/admin/delivery"
            className="inline-flex min-h-[44px] items-center font-medium text-admin-accent underline-offset-2 hover:underline sm:min-h-0"
          >
            Delivery and ordering settings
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
              <p className="text-admin-body text-ink-muted">
                Nothing waiting in the queue. New orders and reservations appear here automatically.
              </p>
            </AdminDividedListItem>
          ) : null}
        </AdminDividedList>
      </AdminSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminSection
          title="Recent orders"
          actions={
            <Link
              href="/admin/orders"
              className="inline-flex min-h-[44px] items-center text-admin-caption font-semibold text-admin-accent hover:underline sm:min-h-0"
            >
              View all
            </Link>
          }
        >
          <AdminTable
            embedded
            caption="Recent orders"
            rows={recentOrders}
            getRowKey={(row) => row.id}
            emptyState={
              <p className="text-admin-body text-ink-muted">No orders yet.</p>
            }
            columns={[
              {
                id: "order",
                header: "Order",
                mobileFullWidth: true,
                cell: (row) => (
                  <div>
                    <p className="font-semibold text-ink admin-tabular">{row.order_number}</p>
                    <p className="text-admin-caption text-ink-muted">{row.customer_name}</p>
                  </div>
                ),
              },
              {
                id: "status",
                header: "Status",
                mobileLabel: "Status",
                cell: (row) => (
                  <AdminOrderStatusPill status={row.status as OrderStatus} />
                ),
              },
              {
                id: "total",
                header: "Total",
                numeric: true,
                cell: (row) => formatPriceCents(row.total_cents),
              },
              {
                id: "placed",
                header: "Placed",
                mobileLabel: "Placed",
                cell: (row) => (
                  <span className="admin-tabular text-ink-muted">
                    {formatOrderTime(row.created_at)}
                  </span>
                ),
              },
            ]}
          />
        </AdminSection>

        <AdminSection
          title="Recent reservations"
          actions={
            <Link
              href="/admin/reservations"
              className="inline-flex min-h-[44px] items-center text-admin-caption font-semibold text-admin-accent hover:underline sm:min-h-0"
            >
              View all
            </Link>
          }
        >
          <AdminTable
            embedded
            caption="Recent reservations"
            rows={recentReservations}
            getRowKey={(row) => row.id}
            emptyState={
              <p className="text-admin-body text-ink-muted">No reservations yet.</p>
            }
            columns={[
              {
                id: "reservation",
                header: "Reservation",
                mobileFullWidth: true,
                cell: (row) => (
                  <div>
                    <p className="font-semibold text-ink admin-tabular">{row.reservation_number}</p>
                    <p className="text-admin-caption text-ink-muted">{row.customer_name}</p>
                  </div>
                ),
              },
              {
                id: "when",
                header: "When",
                mobileLabel: "When",
                cell: (row) => (
                  <span className="admin-tabular">
                    {row.reservation_date} {row.reservation_time.slice(0, 5)}
                  </span>
                ),
              },
              {
                id: "party",
                header: "Party",
                numeric: true,
                cell: (row) => `${row.party_size}`,
              },
              {
                id: "status",
                header: "Status",
                cell: (row) => (
                  <AdminReservationStatusPill status={row.status as ReservationStatus} />
                ),
              },
            ]}
          />
        </AdminSection>
      </div>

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
        <p className="font-semibold text-ink">{title}</p>
        <p className="text-admin-body text-ink-muted">{description}</p>
      </div>
      <IconChevronRight className="h-5 w-5 shrink-0 text-border-strong transition group-hover:text-admin-accent" />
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
        <dt className="text-admin-body font-medium text-ink-muted">{label}</dt>
        <dd className="mt-0.5 text-base font-semibold text-ink admin-tabular">
          {value}
        </dd>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <AdminStatusPill variant={ok ? "confirmed" : "pending"} label={ok ? "OK" : "Review"} />
        <Link
          href={href}
          className="inline-flex min-h-[44px] items-center text-admin-caption font-semibold text-admin-accent hover:underline sm:min-h-0"
        >
          Open
        </Link>
      </div>
    </div>
  );
}