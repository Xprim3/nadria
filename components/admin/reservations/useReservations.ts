"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIntervalWhenVisible } from "@/lib/admin/use-interval-when-visible";
import { playAdminChime, stopAdminChime } from "../admin-chime";
import type { BoardQuery, BookingPage } from "@/lib/reservations/board";
import type { AdminReservationRow } from "@/lib/reservations/admin-reservations";
import type { ReservationStatus } from "@/lib/reservations/types";

export const ReservationCountContext = createContext<
  ((count: number) => void) | null
>(null);
export type Edit = { status?: ReservationStatus; adminNote?: string };
export function useReservations(query: BoardQuery, sound: boolean) {
  const publish = useContext(ReservationCountContext);
  const key = new URLSearchParams({
    ...query,
    page: String(query.page),
    size: String(query.size),
  }).toString();
  const [snapshot, setSnapshot] = useState<{
    key: string;
    data: BookingPage;
  }>();
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const writing = useRef(false);
  const latest = useRef<number | null>(null);
  const current = useRef(key);
  const notify = useRef(sound);
  useEffect(() => {
    notify.current = sound;
    return () => stopAdminChime("reservations");
  }, [sound]);
  const load = useCallback(async () => {
    if (pending.current || writing.current || document.hidden) return;
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/admin/reservations/board", {
        method: "POST",
        body: new URLSearchParams(key),
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const data: BookingPage = await response.json();
      if (controller.signal.aborted || current.current !== key) return;
      const timestamp = data.latest ? Date.parse(data.latest) : 0;
      if (
        latest.current !== null &&
        timestamp > latest.current &&
        notify.current
      )
        void playAdminChime("reservations");
      latest.current = Math.max(latest.current ?? 0, timestamp);
      if (!data.pendingCount) stopAdminChime("reservations");
      publish?.(data.pendingCount);
      setSnapshot({ key, data });
      setProblem("");
    } catch {
      if (pending.current === controller)
        setProblem("Refresh failed. Displayed bookings may be out of date.");
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) pending.current = null;
    }
  }, [key, publish]);
  useEffect(() => {
    current.current = key;
    const timer = setTimeout(() => void load(), query.search ? 300 : 0);
    return () => {
      current.current = "";
      clearTimeout(timer);
      pending.current?.abort();
      pending.current = null;
    };
  }, [key, load, query.search]);
  useIntervalWhenVisible(load, 8000, { refreshOnVisible: false });
  // Returning to a hidden tab should update immediately, even during a debounce.
  useEffect(() => {
    function resume() {
      if (!document.hidden) void load();
    }
    document.addEventListener("visibilitychange", resume);
    return () => document.removeEventListener("visibilitychange", resume);
  }, [load]);
  const reload = useRef(load);
  useEffect(() => {
    reload.current = load;
  }, [load]);
  async function save(row: AdminReservationRow, edit: Edit) {
    if (writing.current || saving) return false;
    writing.current = true;
    pending.current?.abort();
    pending.current = null;
    setSaving(true);
    try {
      const response = await fetch("/api/admin/reservations/" + row.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...edit, expectedVersion: row.version }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 409) throw new Error("conflict");
      if (!response.ok) throw new Error("failed");
      return true;
    } finally {
      writing.current = false;
      if (current.current) await reload.current();
      setSaving(false);
    }
  }
  return {
    data: snapshot?.key === key ? snapshot.data : undefined,
    summary: snapshot?.data,
    problem,
    saving,
    load,
    save,
  };
}
