import { addDaysYmd, daysBetweenInclusive } from "@/lib/admin/sales/date-range";

export function enumerateDayYmdsFromRange(fromYmd: string, toYmd: string): string[] {
  const count = daysBetweenInclusive(fromYmd, toYmd);
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(addDaysYmd(fromYmd, i));
  }
  return out;
}