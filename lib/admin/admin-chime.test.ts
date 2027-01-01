import assert from "node:assert/strict";
import { test } from "node:test";
import { duration, readTone, saveTones, toneFor, tones } from "./alert-tones";
import { POS_PENDING_REMINDER_MS } from "./pos-pending-reminder";

test("the original bell is the fallback and every tone fits between reminders", () => {
  assert.equal(toneFor("unknown").id, "classic");
  assert.equal(tones[0].repeats, 1);
  assert.equal(new Set(tones.map((t) => t.id)).size, 4);
  assert.ok(duration(tones[3]) > 10);
  for (const tone of tones)
    assert.ok(duration(tone) * 1000 < POS_PENDING_REMINDER_MS);
});

test("independent tone choices survive invalid local data", () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let value = "invalid";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => value,
      setItem: (_: string, v: string) => {
        value = v;
      },
    },
  });
  try {
    assert.equal(readTone("orders").id, "classic");
    const data = new FormData();
    data.set("orders", "long");
    data.set("reservations", "double");
    saveTones(data);
    assert.equal(readTone("orders").id, "long");
    assert.equal(readTone("reservations").id, "double");
  } finally {
    if (prior) Object.defineProperty(globalThis, "localStorage", prior);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
