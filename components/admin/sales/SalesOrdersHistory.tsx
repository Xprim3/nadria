"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminButton,
  AdminEmptyState,
  AdminOrderStatusPill,
  AdminPageHeader,
  AdminSection,
  AdminTable,
} from "@/components/admin/AdminUi";
import { IconRefresh } from "@/components/admin/icons";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { AdminInput } from "@/components/admin/ui/AdminInput";
import { AdminSelect } from "@/components/admin/ui/AdminSelect";
import { AdminStatStrip } from "@/components/admin/ui/AdminStatStrip";
import {
  buildSalesRangeSearchParams,
  SalesRangeToolbar,
  type SalesRangeToolbarValue,
} from "@/components/admin/sales/SalesRangeToolbar";
import { SalesOrderDetailModal } from "@/components/admin/sales/SalesOrderDetailModal";
import { formatSalesRangeLabel } from "@/lib/admin/sales/date-range";
import {
  salesPaymentStatusLabel,
  salesPaymentStatusVariant,
  salesPaymentSummaryLabel,
} from "@/lib/admin/sales/payment-display";
import { formatPriceCents } from "@/lib/format";
import { formatOrderPlacedBerlin } from "@/lib/admin/order-time";
import type { OrderStatus } from "@/lib/ordering/types";
import { receiptFulfillmentLabel } from "@/lib/admin/admin-print-receipt";

type OrderRow = {
  id: string;
  order_number: string;
  status: string;
  fulfillment_type: string;
  customer_name: string;
  customer_phone: string;
  payment_method: string;
  payment_status: string | null;
  total_cents: number;
  created_at: string;
};

type ListResponse = {
  orders: OrderRow[];
  totalCount: number;
  totalRevenueCents: number;
  page: number;
  pageSize: number;
  range: { fromYmd: string; toYmd: string };
};

const defaultRange: SalesRangeToolbarValue = {
  preset: "today",
  customFrom: "",
  customTo: "",
};

export function SalesOrdersHistory() {
  const [range, setRange] = useState<SalesRangeToolbarValue>(defaultRange);
  const [status, setStatus] = useState("all");
  const [fulfillment, setFulfillment] = useState("all");
  const [payment, setPayment] = useState("all");
  const [search, setSearch] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const params = buildSalesRangeSearchParams(range);
    params.set("status", status);
    params.set("fulfillment", fulfillment);
    params.set("payment", payment);
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    if (search.trim()) params.set("q", search.trim());
    return params.toString();
  }, [range, status, fulfillment, payment, page, search]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/sales/orders?${queryString}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = (await res.json()) as ListResponse;
      setData(json);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    const tick = () => void fetchList();
    const boot = window.setTimeout(tick, 0);
    return () => window.clearTimeout(boot);
  }, [fetchList]);

  const resetPage = () => setPage(1);

  const rangeLabel =
    data?.range != null
      ? formatSalesRangeLabel({
          preset: range.preset,
          fromYmd: data.range.fromYmd,
          toYmd: data.range.toYmd,
          prevFromYmd: "",
          prevToYmd: "",
          dayCount: 1,
          dayYmds: [],
        })
      : "";

  const totalPages = data
    ? Math.max(1, Math.ceil(data.totalCount / data.pageSize))
    : 1;

  const exportCsv = () => {
    const params = new URLSearchParams(queryString);
    params.set("format", "csv");
    window.open(`/api/admin/sales/orders?${params.toString()}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Orders history"
        description="Search and export past orders. Times are shown in Europe/Berlin."
      >
        <AdminButton
          variant="secondary"
          type="button"
          onClick={() => void fetchList()}
          disabled={loading}
          className="min-h-[44px] gap-2"
        >
          <IconRefresh className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </AdminButton>
        <AdminButton
          variant="primary"
          type="button"
          onClick={exportCsv}
          className="min-h-[44px]"
        >
          Export CSV
        </AdminButton>
      </AdminPageHeader>

      <div className="space-y-4 rounded-card border border-border bg-surface px-4 py-4 sm:px-5">
        <SalesRangeToolbar
          value={range}
          onChange={(next) => {
            setRange(next);
            resetPage();
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1">
            <span className="text-admin-caption font-medium text-ink-muted">Status</span>
            <AdminSelect
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                resetPage();
              }}
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="out_for_delivery">Out for delivery</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </AdminSelect>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-admin-caption font-medium text-ink-muted">Fulfillment</span>
            <AdminSelect
              value={fulfillment}
              onChange={(e) => {
                setFulfillment(e.target.value);
                resetPage();
              }}
            >
              <option value="all">All</option>
              <option value="delivery">Delivery</option>
              <option value="pickup">Pickup</option>
            </AdminSelect>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-admin-caption font-medium text-ink-muted">Payment</span>
            <AdminSelect
              value={payment}
              onChange={(e) => {
                setPayment(e.target.value);
                resetPage();
              }}
            >
              <option value="all">All</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </AdminSelect>
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-1">
            <span className="text-admin-caption font-medium text-ink-muted">Search</span>
            <div className="flex gap-2">
              <AdminInput
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Order #, name, phone"
                className="min-w-0 flex-1"
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSearch(searchDraft);
                }}
              />
              <AdminButton
                variant="secondary"
                type="button"
                className="shrink-0"
                onClick={() => {
                  setSearch(searchDraft);
                  resetPage();
                }}
              >
                Search
              </AdminButton>
            </div>
          </label>
        </div>
      </div>

      <AdminStatStrip
        items={[
          {
            label: "Orders",
            value: data?.totalCount ?? (loading ? "…" : "0"),
            hint: rangeLabel ? `Matching filters · ${rangeLabel}` : undefined,
          },
          {
            label: "Total revenue",
            value: data ? formatPriceCents(data.totalRevenueCents) : loading ? "…" : formatPriceCents(0),
            hint: "Excludes cancelled orders",
          },
        ]}
      />

      <AdminSection title="Orders">
        <AdminTable
          embedded
          rows={data?.orders ?? []}
          getRowKey={(row) => row.id}
          caption="Sales orders history"
          emptyState={
            <AdminEmptyState
              title="No orders in this range"
              description="Try widening the date range or clearing filters."
            />
          }
          columns={[
            {
              id: "number",
              header: "Order",
              mobileFullWidth: true,
              cell: (row) => (
                <span className="font-semibold text-ink admin-tabular">{row.order_number}</span>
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
              id: "fulfillment",
              header: "Fulfillment",
              mobileLabel: "Fulfillment",
              cell: (row) => (
                <AdminBadge variant="neutral">
                  {receiptFulfillmentLabel(
                    row.fulfillment_type === "pickup" ? "pickup" : "delivery",
                  )}
                </AdminBadge>
              ),
            },
            {
              id: "date",
              header: "Date / time",
              mobileLabel: "Placed",
              cell: (row) => (
                <span className="admin-tabular text-ink-muted">
                  {formatOrderPlacedBerlin(row.created_at)}
                </span>
              ),
            },
            {
              id: "customer",
              header: "Customer",
              mobileLabel: "Customer",
              cell: (row) => (
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{row.customer_name}</p>
                  <p className="truncate text-admin-caption text-ink-muted admin-tabular">
                    {row.customer_phone}
                  </p>
                </div>
              ),
            },
            {
              id: "payment",
              header: "Payment",
              mobileLabel: "Payment",
              cell: (row) => (
                <div className="flex flex-col gap-1">
                  <span className="text-admin-caption text-ink-muted">
                    {salesPaymentSummaryLabel(row.payment_method, row.payment_status)}
                  </span>
                  <AdminBadge
                    variant={salesPaymentStatusVariant(
                      row.payment_method,
                      row.payment_status,
                    )}
                  >
                    {salesPaymentStatusLabel(row.payment_method, row.payment_status)}
                  </AdminBadge>
                </div>
              ),
            },
            {
              id: "total",
              header: "Total",
              mobileLabel: "Total",
              numeric: true,
              cell: (row) => (
                <span className="font-semibold text-ink admin-tabular">
                  {formatPriceCents(row.total_cents)}
                </span>
              ),
            },
            {
              id: "actions",
              header: "",
              mobileLabel: "Actions",
              cell: (row) => (
                <AdminButton
                  variant="secondary"
                  type="button"
                  className="min-h-[38px]"
                  onClick={() => setSelectedId(row.id)}
                >
                  View
                </AdminButton>
              ),
            },
          ]}
        />
        {data && data.totalCount > 0 ? (
          <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-admin-caption text-ink-muted admin-tabular">
              {(data.page - 1) * data.pageSize + 1}-
              {Math.min(data.page * data.pageSize, data.totalCount)} of {data.totalCount}
            </p>
            <div className="flex flex-wrap gap-2">
              <AdminButton
                variant="secondary"
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </AdminButton>
              <AdminButton
                variant="secondary"
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </AdminButton>
            </div>
          </div>
        ) : null}
      </AdminSection>

      <SalesOrderDetailModal orderId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}