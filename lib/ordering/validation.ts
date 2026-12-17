export type VatRate = 7 | 19;

export function parseVatRate(raw: number): VatRate {
  if (raw === 7 || raw === 19) return raw;
  throw new Error("Der Mehrwertsteuersatz muss 7 % oder 19 % sein.");
}

export function parseNonNegativeCents(raw: number, label: string) {
  if (!Number.isFinite(raw) || raw < 0) {
    throw new Error(`${label} darf nicht negativ sein.`);
  }
  return Math.round(raw);
}

export function parsePositiveMinutes(raw: number, label: string) {
  if (!Number.isFinite(raw) || raw <= 0) {
    throw new Error(`${label} muss größer als 0 sein.`);
  }
  return Math.round(raw);
}

export function validateModifierBounds(input: {
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
}) {
  const minSelect = Math.max(0, Math.floor(input.minSelect));
  let maxSelect = Math.max(0, Math.floor(input.maxSelect));
  if (input.isRequired && minSelect < 1) {
    throw new Error(
      "Bei Pflicht-Extras muss die Mindestauswahl mindestens 1 sein.",
    );
  }
  if (maxSelect < minSelect) {
    throw new Error(
      "Die Maximalauswahl darf nicht kleiner als die Mindestauswahl sein.",
    );
  }
  if (maxSelect === 0 && input.isRequired) {
    maxSelect = Math.max(1, minSelect);
  }
  return { minSelect, maxSelect };
}

export function parsePriceToCents(value: string) {
  const normalized = value.replace(",", ".").trim();
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Der Preis muss eine nicht negative Zahl sein.");
  }
  return Math.round(parsed * 100);
}