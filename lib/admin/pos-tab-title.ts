export const POS_BASE_DOCUMENT_TITLE = "Live Order POS";

export function formatPosDocumentTitle(pendingCount: number): string {
  if (pendingCount <= 0) {
    return POS_BASE_DOCUMENT_TITLE;
  }
  const label = pendingCount === 1 ? "New Order!" : "New Orders!";
  return `(${pendingCount}) ${label} | ${POS_BASE_DOCUMENT_TITLE}`;
}