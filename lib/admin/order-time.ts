const BERLIN = "Europe/Berlin";

export function formatElapsedSince(
  iso: string,
  nowMs: number = Date.now(),
): string {
  const ms = Math.max(0, nowMs - new Date(iso).getTime());
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.floor(min / 60);
  const remMin = min % 60;
  if (remMin === 0) return `${hours}h ago`;
  return `${hours}h ${remMin}m ago`;
}

export function formatOrderPlacedBerlin(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: BERLIN,
    dateStyle: "short",
    timeStyle: "short",
  });
}

export function formatSyncTimeBerlin(date: Date): string {
  return date.toLocaleString("en-GB", {
    timeZone: BERLIN,
    timeStyle: "medium",
  });
}

export function formatRelativeSyncLabel(date: Date, nowMs: number = Date.now()): string {
  const sec = Math.floor((nowMs - date.getTime()) / 1000);
  if (sec < 5) return "Synced just now";
  if (sec < 60) return `Synced ${sec}s ago`;
  const min = Math.floor(sec / 60);
  return `Synced ${min}m ago`;
}