export const ADRIA_POS_SOUND_STORAGE_KEY = "adria_pos_sound_enabled";

export type StringStorage = Pick<Storage, "getItem" | "setItem">;

export function readPosSoundEnabled(
  storage: StringStorage | null | undefined,
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ADRIA_POS_SOUND_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writePosSoundEnabled(
  storage: StringStorage | null | undefined,
  enabled: boolean,
): void {
  if (!storage) return;
  try {
    storage.setItem(ADRIA_POS_SOUND_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage unavailable
  }
}