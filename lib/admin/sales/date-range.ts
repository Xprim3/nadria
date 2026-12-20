import { getTodayYmdInZone } from "@/lib/format";

export const SALES_BERLIN_TZ = "Europe/Berlin";

export type SalesRangePreset = "today" | "last7" | "last30" | "custom";

export type SalesDateRange = {
  preset: SalesRangePreset;
  fromYmd: string;
  toYmd: string;
  prevFromYmd: string;
  prevToYmd: string;
  dayCount: number;
  /** Berlin calendar days from `fromYmd` through `toYmd`, inclusive. */
  dayYmds: string[];
};

function parseYmdUtc(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDaysYmd(ymd: string, days: number): string {
  const next = new Date(parseYmdUtc(ymd) + days * 86_400_000);
  return next.toISOString().slice(0, 10);
}

export function daysBetweenInclusive(fromYmd: string, toYmd: string): number {
  const diff = Math.round((parseYmdUtc(toYmd) - parseYmdUtc(fromYmd)) / 86_400_000);
  return diff + 1;
}

function enumerateDayYmds(fromYmd: string, toYmd: string): string[] {
  const out: string[] = [];
  let cursor = fromYmd;
  while (parseYmdUtc(cursor) <= parseYmdUtc(toYmd)) {
    out.push(cursor);
    cursor = addDaysYmd(cursor, 1);
  }
  return out;
}

export function resolveSalesDateRange(input: {
  preset: SalesRangePreset;
  customFromYmd?: string | null;
  customToYmd?: string | null;
  now?: Date;
}): SalesDateRange | { error: string } {
  const now = input.now ?? new Date();
  const today = getTodayYmdInZone(SALES_BERLIN_TZ);

  let fromYmd: string;
  let toYmd: string;

  switch (input.preset) {
    case "today":
      fromYmd = today;
      toYmd = today;
      break;
    case "last7":
      fromYmd = addDaysYmd(today, -6);
      toYmd = today;
      break;
    case "last30":
      fromYmd = addDaysYmd(today, -29);
      toYmd = today;
      break;
    case "custom": {
      const from = input.customFromYmd?.trim();
      const to = input.customToYmd?.trim();
      if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        return { error: "Custom range requires valid from and to dates (YYYY-MM-DD)." };
      }
      if (parseYmdUtc(from) > parseYmdUtc(to)) {
        return { error: "Custom range start must be on or before the end date." };
      }
      fromYmd = from;
      toYmd = to;
      break;
    }
    default: {
      const _exhaustive: never = input.preset;
      return _exhaustive;
    }
  }

  void now;
  const dayCount = daysBetweenInclusive(fromYmd, toYmd);
  const prevToYmd = addDaysYmd(fromYmd, -1);
  const prevFromYmd = addDaysYmd(prevToYmd, -(dayCount - 1));

  return {
    preset: input.preset,
    fromYmd,
    toYmd,
    prevFromYmd,
    prevToYmd,
    dayCount,
    dayYmds: enumerateDayYmds(fromYmd, toYmd),
  };
}

export function parseSalesRangePreset(raw: string | null): SalesRangePreset {
  if (raw === "today" || raw === "last7" || raw === "last30" || raw === "custom") {
    return raw;
  }
  return "today";
}

export function formatSalesRangeLabel(range: SalesDateRange): string {
  if (range.fromYmd === range.toYmd) {
    return formatBerlinDayLabel(range.fromYmd);
  }
  return `${formatBerlinDayLabel(range.fromYmd)} to ${formatBerlinDayLabel(range.toYmd)}`;
}

export function formatBerlinDayLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return date.toLocaleDateString("en-GB", {
    timeZone: SALES_BERLIN_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatBerlinDayShort(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return date.toLocaleDateString("en-GB", {
    timeZone: SALES_BERLIN_TZ,
    day: "numeric",
    month: "short",
  });
}