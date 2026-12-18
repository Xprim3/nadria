import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ADRIA_POS_SOUND_STORAGE_KEY,
  readPosSoundEnabled,
  writePosSoundEnabled,
} from "@/lib/admin/pos-sound";

function mockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
  };
}

describe("pos sound preference storage", () => {
  it("defaults to off", () => {
    const storage = mockStorage();
    assert.equal(readPosSoundEnabled(storage), false);
  });

  it("persists enabled flag under the dedicated key", () => {
    const storage = mockStorage();
    writePosSoundEnabled(storage, true);
    assert.equal(storage.getItem(ADRIA_POS_SOUND_STORAGE_KEY), "1");
    assert.equal(readPosSoundEnabled(storage), true);
    writePosSoundEnabled(storage, false);
    assert.equal(storage.getItem(ADRIA_POS_SOUND_STORAGE_KEY), "0");
    assert.equal(readPosSoundEnabled(storage), false);
  });

  it("returns false when storage is missing", () => {
    assert.equal(readPosSoundEnabled(null), false);
  });
});