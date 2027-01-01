import { SalesSummary } from "./SalesSummary";
import { useState } from "react";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { financialCsv, type FinancialReport } from "@/lib/admin/sales/records";
import type { SalesDashboardPayload } from "@/lib/admin/sales/dashboard-aggregate";

export function SalesRecords({
  data,
  fulfillment,
}: {
  data: SalesDashboardPayload;
  fulfillment: string;
}) {
  const [summary, setSummary] = useState<FinancialReport>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { fromYmd: from, toYmd: to } = data.range;
  async function download(format: "csv" | "json" | "summary") {
    setBusy(true);
    setSummary(undefined);
    setMessage("");
    try {
      const params = new URLSearchParams({
        range: "custom",
        from,
        to,
        fulfillment,
      });
      const res = await fetch("/api/admin/sales/records?" + params, {
        cache: "no-store",
      });
      if (!res.ok) throw Error();
      const report: FinancialReport = await res.json();
      if (
        report.from !== from ||
        report.to !== to ||
        report.fulfillment !== fulfillment ||
        report.orders.length !== data.kpis.orderCount ||
        report.sales_incl_vat_cents !== data.kpis.totalSalesCents
      ) {
        setMessage(
          "Records differ from this dashboard. Refresh and retry before exporting.",
        );
        return;
      }
      if (format === "summary") {
        setSummary(report);
        return;
      }
      const file = new Blob(
        [format === "csv" ? financialCsv(report) : JSON.stringify(report)],
        {
          type:
            format === "csv" ? "text/csv;charset=utf-8" : "application/json",
        },
      );
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = `adria-${from}-${to}-${fulfillment}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      setMessage(
        `${report.count} orders · ${report.review_count} flagged for review`,
      );
    } catch {
      setMessage("Export failed. Try a shorter period or check your session.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <h2 className="font-semibold">Financial records</h2>
      <p className="text-sm text-ink-muted">
        Selected orders by Berlin order date, including cancellations. Refunds
        reduce the original order. Amounts in euro cents. CSV shows order totals
        on the first item only.
      </p>
      <div className="flex flex-wrap gap-2">
        <AdminButton disabled={busy} onClick={() => download("summary")}>
          View report
        </AdminButton>
        {(["csv", "json"] as const).map((f) => (
          <AdminButton
            key={f}
            disabled={busy}
            variant={f === "csv" ? "primary" : "secondary"}
            onClick={() => download(f)}
          >
            Export {f.toUpperCase()}
          </AdminButton>
        ))}
      </div>
      {summary && <SalesSummary report={summary} />}
      <p role="status" className="text-sm">
        {busy ? "Checking totals…" : message}
      </p>
      <p className="text-xs text-ink-muted">
        Current records only. No certified TSE or DSFinV-K export.
      </p>
    </section>
  );
}
