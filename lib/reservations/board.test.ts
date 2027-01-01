import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBoardQuery, transitions } from "./board";
const read = (extra: Record<string, string>) =>
  parseBoardQuery(
    new URLSearchParams({
      date: "2026-03-22",
      view: "queue",
      status: "active",
      page: "1",
      size: "5",
      ...extra,
    }),
  );
test("reservation paging accepts only bounded queries and real calendar dates", () => {
  assert.equal(read({})?.size, 5);
  for (const view of ["overview", "confirmed", "finished", "history"])
    assert.equal(read({ view })?.view, view);
  assert.equal(read({ size: "10", search: "  Müller  " })?.search, "Müller");
  for (const [key, value] of Object.entries({
    date: "2026-02-29",
    view: "invalid",
    status: "bogus",
    page: "1.2",
    size: "1000",
    search: "a".repeat(101),
  }))
    assert.equal(read({ [key]: value }), null);
  assert.equal(read({ page: "0" }), null);
  assert.equal(
    read({ date: "2028-02-29", view: "day", status: "confirmed" })?.date,
    "2028-02-29",
  );
});
test("completed, declined and cancelled bookings cannot trigger another confirmation", () => {
  assert.deepEqual(transitions.pending, ["confirmed", "declined"]);
  assert.deepEqual(transitions.confirmed, ["completed", "cancelled"]);
  for (const final of ["completed", "declined", "cancelled"] as const)
    assert.deepEqual(transitions[final], []);
});
