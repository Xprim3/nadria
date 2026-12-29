import { updateMenuPdf } from "@/app/admin/actions";
import {
  adminButtonClass,
  AdminExpandableRow,
  AdminField,
  AdminInsetDividers,
  AdminInput,
  AdminSection,
  AdminSubmitButton,
  adminFormActions,
  fileInputClass,
} from "@/components/admin/ui";
import { getMenuPdfUrl } from "@/lib/storage/public-urls";

export function MenuPdfsPanel() {
  return (
    <AdminSection
      title="Menu PDFs"
      description="These downloads stay on the homepage until you replace the files."
    >
      <AdminInsetDividers>
        <MenuPdfRow
          kind="dineIn"
          title="Dine-in menu"
          description="Opened from the dine-in card on the homepage."
          href={getMenuPdfUrl("dineIn")}
        />
        <MenuPdfRow
          kind="delivery"
          title="Takeaway & delivery menu"
          description="Opened from the takeaway and delivery card."
          href={getMenuPdfUrl("delivery")}
        />
      </AdminInsetDividers>
    </AdminSection>
  );
}

function MenuPdfRow({
  kind,
  title,
  description,
  href,
}: {
  kind: "dineIn" | "delivery";
  title: string;
  description: string;
  href: string;
}) {
  return (
    <AdminExpandableRow
      summary={
        <div>
          <p className="font-semibold text-ink">{title}</p>
          <p className="text-admin-body text-ink-muted">{description}</p>
        </div>
      }
    >
      <form action={updateMenuPdf} className="space-y-4">
        <input type="hidden" name="menu_kind" value={kind} />
        <AdminField
          label="PDF file"
          hint="Uploading again replaces the current file."
          id={`pdf-${kind}`}
        >
          <AdminInput
            id={`pdf-${kind}`}
            name="pdf"
            type="file"
            accept="application/pdf,.pdf"
            required
            className={fileInputClass}
          />
        </AdminField>
        <div className={adminFormActions}>
          <AdminSubmitButton>Upload PDF</AdminSubmitButton>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className={adminButtonClass("secondary")}
          >
            Open current PDF
          </a>
        </div>
      </form>
    </AdminExpandableRow>
  );
}