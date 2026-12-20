/** Minimum time after any chime before the pending-order reminder may ring again. */
export const POS_PENDING_REMINDER_MS = 15_000;

/**
 * Skip a reminder tick that lands on the same poll refresh as a new-order chime
 * (poll + reminder timers can fire within a few ms of each other).
 */
export const POS_CHIME_SAME_POLL_GUARD_MS = 2_500;

export function shouldPlayPendingReminderChime(input: {
  soundOn: boolean;
  pendingCount: number;
  nowMs: number;
  lastChimePlayedAtMs: number | null;
}): boolean {
  if (!input.soundOn || input.pendingCount <= 0) {
    return false;
  }
  if (input.lastChimePlayedAtMs == null) {
    return true;
  }
  return input.nowMs - input.lastChimePlayedAtMs >= POS_PENDING_REMINDER_MS;
}

export function shouldSkipReminderBecausePollJustChimed(input: {
  nowMs: number;
  lastChimePlayedAtMs: number | null;
}): boolean {
  if (input.lastChimePlayedAtMs == null) {
    return false;
  }
  return input.nowMs - input.lastChimePlayedAtMs < POS_CHIME_SAME_POLL_GUARD_MS;
}