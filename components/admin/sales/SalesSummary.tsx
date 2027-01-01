import { createPortal } from "react-dom";
import type { FinancialReport } from "@/lib/admin/sales/records";
import { formatPriceCents as money } from "@/lib/format";
import { AdminButton } from "@/components/admin/ui/AdminButton";

export function SalesSummary({ report: r }: { report: FinancialReport }) {
  const content = (
    <article className="space-y-3 text-sm tabular-nums">
      <h2 className="font-semibold text-lg">Adria · Online order report</h2>
      <p>
        {r.from} – {r.to} · Berlin · {r.fulfillment} · EUR
      </p>
      <p>
        {r.count} orders ·{" "}
        <strong>{money(r.sales_incl_vat_cents)} incl. VAT</strong> ·{" "}
        {r.review_count} flagged
      </p>
      {[r.yearly, r.monthly].map((rows, index) => (
        <table key={index} className="w-full text-right">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left">{index ? "Month" : "Year"}</th>
              <th>Orders</th>
              <th>Paid sales</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.period}>
                <td className="text-left py-1">{row.period}</td>
                <td>{row.count}</td>
                <td>{money(row.sales_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <h3 className="font-semibold">Estimated VAT on items</h3>
      <table className="w-full text-right">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left">Rate</th>
            <th>Gross</th>
            <th>VAT</th>
          </tr>
        </thead>
        <tbody>
          {r.vat.map((b) => (
            <tr key={b.rate}>
              <td className="text-left py-1">{b.rate}%</td>
              <td>{money(b.gross_cents)}</td>
              <td>{money(b.vat_cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="font-semibold">
        Sales without VAT allocation · {money(r.unallocated_cents)}
      </p>
      <p className="text-xs leading-relaxed">
        Only selected dates are included. Counts include cancellations. Paid
        sales exclude cancellations and apply refunds to the original order
        date. VAT is rounded per item line. Fees, partially refunded orders,
        flagged sales and unknown rates are excluded from the estimate.
      </p>
      <p className="text-xs">Generated {r.generated_at}</p>
    </article>
  );
  return (
    <>
      {content}
      <AdminButton onClick={() => window.print()}>Print / Save PDF</AdminButton>
      {createPortal(
        <div id="sales-print" className="hidden">
          {content}
        </div>,
        document.body,
      )}
      <style>
        {
          "@media print {body:has(> #sales-print)>:not(#sales-print){display:none!important} body:has(> #sales-print),html:has(#sales-print){height:auto!important;overflow:visible!important} #sales-print{display:block!important;color:black;background:white} #sales-print tr{break-inside:avoid}}"
        }
      </style>
    </>
  );
}
