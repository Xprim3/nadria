export type VatRate = 7 | 19;

export function parseVatRate(raw: number): VatRate {
  if (raw === 7 || raw === 19) return raw;
  throw new Error("VAT rate must be 7% or 19%.");
}

export function parseNonNegativeCents(raw: number, label: string) {
  if (!Number.isFinite(raw) || raw < 0) {
    throw new Error(`${label} cannot be negative.`);
  }
  return Math.round(raw);
}

export function parsePositiveMinutes(raw: number, label: string) {
  if (!Number.isFinite(raw) || raw <= 0) {
    throw new Error(`${label} must be greater than 0.`);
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
      "Required modifier groups must have a minimum selection of at least 1.",
    );
  }
  if (maxSelect < minSelect) {
    throw new Error("Maximum selection cannot be less than minimum selection.");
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
    throw new Error("Price must be a non-negative number.");
  }
  return Math.round(parsed * 100);
}