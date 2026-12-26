import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  POS_CHIME_SAME_POLL_GUARD_MS,
  POS_PENDING_REMINDER_MS,
  shouldPlayPendingReminderChime,
  shouldSkipReminderBecausePollJustChimed,
} from "@/lib/admin/pos-pending-reminder";

describe("pending reminder chime gating", () => {
  it("does not remind when sound is off or kitchen is clear", () => {
    assert.equal(
      shouldPlayPendingReminderChime({
        soundOn: false,
        pendingCount: 2,
        nowMs: 30_000,
        lastChimePlayedAtMs: 0,
      }),
      false,
    );
    assert.equal(
      shouldPlayPendingReminderChime({
        soundOn: true,
        pendingCount: 0,
        nowMs: 30_000,
        lastChimePlayedAtMs: 0,
      }),
      false,
    );
  });

  it("waits 15 seconds after the last chime", () => {
    const last = 1_000;
    assert.equal(
      shouldPlayPendingReminderChime({
        soundOn: true,
        pendingCount: 1,
        nowMs: last + POS_PENDING_REMINDER_MS - 1,
        lastChimePlayedAtMs: last,
      }),
      false,
    );
    assert.equal(
      shouldPlayPendingReminderChime({
        soundOn: true,
        pendingCount: 1,
        nowMs: last + POS_PENDING_REMINDER_MS,
        lastChimePlayedAtMs: last,
      }),
      true,
    );
  });

  it("skips reminder ticks that land right after a poll chime", () => {
    const last = 5_000;
    assert.equal(
      shouldSkipReminderBecausePollJustChimed({
        nowMs: last + POS_CHIME_SAME_POLL_GUARD_MS - 1,
        lastChimePlayedAtMs: last,
      }),
      true,
    );
    assert.equal(
      shouldSkipReminderBecausePollJustChimed({
        nowMs: last + POS_CHIME_SAME_POLL_GUARD_MS,
        lastChimePlayedAtMs: last,
      }),
      false,
    );
  });
});