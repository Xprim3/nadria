"use client";
import { useEffect, useRef, useState } from "react";
import {
  tones,
  duration,
  readTone,
  toneFor,
  type AlertKind,
} from "@/lib/admin/alert-tones";
import { playTone } from "./admin-chime";
import { inputClass } from "./ui";

export function AlertToneFields({ open }: { open: boolean }) {
  const [choices, setChoices] = useState(() => ({
    orders: readTone("orders"),
    reservations: readTone("reservations"),
  }));
  const [playing, setPlaying] = useState<AlertKind | null>(null);
  const [error, setError] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(() => () => current.current?.abort(), [open]);
  function stop() {
    current.current?.abort();
    setPlaying(null);
    setError(false);
  }
  async function preview(kind: AlertKind) {
    stop();
    if (playing === kind) return;
    const controller = new AbortController();
    current.current = controller;
    setPlaying(kind);
    const ok = await playTone(
      choices[kind],
      "preview",
      controller.signal,
    ).catch(() => false);
    if (controller.signal.aborted) return;
    if (!ok) {
      setPlaying(null);
      setError(true);
      return;
    }
    const timer = window.setTimeout(stop, duration(choices[kind]) * 1000 + 80);
    controller.signal.addEventListener(
      "abort",
      () => window.clearTimeout(timer),
      { once: true },
    );
  }
  return (
    <>
      <p>
        Choose a sound for this browser. Enable alerts on Live POS and
        Reservations to hear them.
      </p>
      {(["orders", "reservations"] as const).map((kind) => {
        const label =
          kind === "orders" ? "Orders and reminders" : "Reservations";
        const active = playing === kind;
        return (
          <div key={kind} className="rounded-2xl border border-border p-4">
            <label className="block font-semibold">
              {label}
              <select
                className={inputClass + " mt-3 w-full font-normal"}
                name={kind}
                value={choices[kind].id}
                onChange={(e) => {
                  stop();
                  setChoices({ ...choices, [kind]: toneFor(e.target.value) });
                }}
              >
                {tones.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {duration(t).toFixed(1)} s
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="admin-focus-ring mt-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-admin-accent hover:bg-admin-accent-soft"
              onClick={() => void preview(kind)}
              aria-label={(active ? "Stop " : "Preview ") + kind}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                aria-hidden="true"
                fill="currentColor"
              >
                <path d={active ? "M3 3h10v10H3z" : "M4 2l10 6-10 6z"} />
              </svg>
              {active ? "Stop" : "Preview"}
            </button>
          </div>
        );
      })}
      {error && (
        <div role="alert">
          Sound unavailable. Check your browser’s audio permissions.
        </div>
      )}
    </>
  );
}
