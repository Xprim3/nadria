/**
 * Keeps modal content available while `open` is false but the exit transition has not finished.
 */
export function mergeAdminModalOrderSnapshot<T>(
  snapshot: T | null,
  incoming: T | null,
): T | null {
  if (incoming != null) return incoming;
  return snapshot;
}

export function shouldMountAdminModalWithOrderSnapshot(
  open: boolean,
  snapshot: unknown | null,
  incoming: unknown | null,
): boolean {
  if (open) return true;
  if (incoming != null) return true;
  return snapshot != null;
}

export function adminModalOrderSnapshotAfterExitComplete(open: boolean): null {
  if (open) {
    throw new Error("Exit complete should not clear snapshot while modal is open");
  }
  return null;
}