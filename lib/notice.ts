/** Notice placement on the public homepage. */
export type NoticeKind = "strip" | "hero";

export const NOTICE_KIND_OPTIONS: { value: NoticeKind; label: string }[] = [
  { value: "strip", label: "Homepage strip (Notices)" },
  { value: "hero", label: "Hero highlight (not in strip)" },
];

export function normalizeNoticeKind(value: unknown): NoticeKind {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (raw === "hero") return "hero";
  return "strip";
}

export function isStripNoticeKind(kind: string | null | undefined) {
  return normalizeNoticeKind(kind) !== "hero";
}