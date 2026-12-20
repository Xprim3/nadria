import {
  parseSalesRangePreset,
  resolveSalesDateRange,
  type SalesDateRange,
} from "@/lib/admin/sales/date-range";
import {
  parseSalesFulfillmentFilter,
  parseSalesPaymentFilter,
  parseSalesStatusFilter,
} from "@/lib/admin/sales/filters";

export function parseSalesRangeFromSearchParams(
  params: URLSearchParams,
): SalesDateRange | { error: string; status: number } {
  const preset = parseSalesRangePreset(params.get("range"));
  const resolved = resolveSalesDateRange({
    preset,
    customFromYmd: params.get("from"),
    customToYmd: params.get("to"),
  });
  if ("error" in resolved) {
    return { error: resolved.error, status: 400 };
  }
  return resolved;
}

export function parseSalesListFilters(params: URLSearchParams) {
  const pageRaw = Number.parseInt(params.get("page") ?? "1", 10);
  const sizeRaw = Number.parseInt(params.get("pageSize") ?? "25", 10);
  return {
    status: parseSalesStatusFilter(params.get("status")),
    fulfillment: parseSalesFulfillmentFilter(params.get("fulfillment")),
    payment: parseSalesPaymentFilter(params.get("payment")),
    search: params.get("q"),
    page: Number.isFinite(pageRaw) ? pageRaw : 1,
    pageSize: Number.isFinite(sizeRaw) ? sizeRaw : 25,
  };
}

export function parseSalesDashboardFulfillment(params: URLSearchParams) {
  return parseSalesFulfillmentFilter(params.get("fulfillment"));
}