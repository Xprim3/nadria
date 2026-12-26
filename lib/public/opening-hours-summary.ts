import { formatTimeHm, weekdayLabel, type OpeningHoursInterval } from "@/lib/format";

export type DayHours = OpeningHoursInterval & { day_of_week: number };

function intervalLabel(h: OpeningHoursInterval): string {
  if (h.is_closed) return "Geschlossen";
  const o = formatTimeHm(h.open_time);
  const c = formatTimeHm(h.close_time);
  const o2 = formatTimeHm(h.second_open_time);
  const c2 = formatTimeHm(h.second_close_time);
  const parts: string[] = [];
  if (o && c) parts.push(`${o} bis ${c}`);
  if (o2 && c2) parts.push(`${o2} bis ${c2}`);
  if (parts.length === 0) return "Geschlossen";
  return parts.join(", ");
}

function dayRangeLabel(start: number, end: number): string {
  const startLabel = weekdayLabel(start, "short", "de");
  const endLabel = weekdayLabel(end, "short", "de");
  if (start === end) return startLabel;
  return `${startLabel} bis ${endLabel}`;
}

/**
 * Compact German summary for the hero strip, e.g.
 * `Di bis So: 11:00 bis 14:00, 17:00 bis 22:00 Uhr`
 */
export function formatHeroOpeningHoursSummary(rows: DayHours[]): string | null {
  if (rows.length === 0) return null;

  const days: DayHours[] = [];
  for (let d = 0; d <= 6; d++) {
    days.push(
      rows.find((r) => r.day_of_week === d) ?? {
        day_of_week: d,
        is_closed: true,
        open_time: null,
        close_time: null,
        second_open_time: null,
        second_close_time: null,
      },
    );
  }

  const openDays = days.filter((d) => !d.is_closed);
  if (openDays.length === 0) return "Derzeit geschlossen";

  const groups: { start: number; end: number; label: string }[] = [];
  for (const day of openDays) {
    const label = intervalLabel(day);
    const last = groups[groups.length - 1];
    if (last && last.label === label && last.end === day.day_of_week - 1) {
      last.end = day.day_of_week;
    } else {
      groups.push({ start: day.day_of_week, end: day.day_of_week, label });
    }
  }

  if (groups.length === 1) {
    const g = groups[0]!;
    return `${dayRangeLabel(g.start, g.end)}: ${g.label} Uhr`;
  }

  return groups
    .map((g) => `${dayRangeLabel(g.start, g.end)}: ${g.label}`)
    .join("; ");
}