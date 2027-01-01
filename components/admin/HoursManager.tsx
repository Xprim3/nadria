"use client";
import { useEffect, useState, type FormEvent } from "react";
import { copyOpeningHoursToWeek, updateOpeningHour } from "@/app/admin/actions";
import type { OpeningHour } from "@/lib/admin/data";
import { getDbDayOfWeek, weekdayLabel } from "@/lib/format";
import { getOpenStatus, restaurantTimeZone } from "@/lib/open-status";
import { AdminButton, AdminToggle, inputClass } from "./ui";
import { AdminSheet } from "./ui/AdminSheet";

const days = [0, 1, 2, 3, 4, 5, 6];
function periods(row?: OpeningHour) {
  if (!row || row.is_closed) return [];
  return [
    [row.open_time, row.close_time],
    [row.second_open_time, row.second_close_time],
  ].flatMap(([a, b]) =>
    a && b ? [a.slice(0, 5) + " – " + b.slice(0, 5)] : [],
  );
}
function summary(row?: OpeningHour) {
  return row?.is_closed ? "Closed" : periods(row).join("  ·  ") || "Not set";
}
function Period({
  row,
  second = false,
}: {
  row?: OpeningHour;
  second?: boolean;
}) {
  return (
    <fieldset className="grid min-w-0 grid-cols-2 gap-3">
      <legend className="mb-2 font-semibold">
        {second ? "Second period" : "First period"}
      </legend>
      {(["open_time", "close_time"] as const).map((field) => {
        const name = second ? (`second_${field}` as const) : field;
        return (
          <label key={name} className="min-w-0 text-sm text-ink-muted">
            {field === "open_time" ? "Opens" : "Closes"}
            <input
              name={name}
              required
              type="time"
              className={inputClass + " mt-1 min-w-0 appearance-none"}
              defaultValue={row?.[name]?.slice(0, 5) ?? ""}
            />
          </label>
        );
      })}
    </fieldset>
  );
}
function DayForm({ day, row }: { day: number; row?: OpeningHour }) {
  const [closed, setClosed] = useState(row?.is_closed ?? false);
  const [split, setSplit] = useState(
    !!(row?.second_open_time || row?.second_close_time),
  );
  return (
    <>
      <input type="hidden" name="day_of_week" value={day} />
      <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-1 font-medium">
        Closed all day
        <AdminToggle
          label="Closed all day"
          checked={closed}
          onChange={setClosed}
        />
      </div>
      {closed && (
        <>
          <input type="hidden" name="is_closed" value="on" />
          <p>Saving will clear all opening times for {weekdayLabel(day)}.</p>
        </>
      )}
      <fieldset hidden={closed} disabled={closed} className="min-w-0 space-y-4">
        <Period row={row} />
        <div className="flex items-center justify-between border-t border-border pt-2 font-medium">
          Split hours
          <AdminToggle
            label="Split hours"
            checked={split}
            onChange={setSplit}
          />
        </div>
        <fieldset hidden={!split} disabled={!split} className="min-w-0">
          <Period row={row} second />
        </fieldset>
      </fieldset>
    </>
  );
}
function validate(data: FormData) {
  const a = String(data.get("open_time") ?? ""),
    b = String(data.get("close_time") ?? ""),
    c = String(data.get("second_open_time") ?? ""),
    d = String(data.get("second_close_time") ?? "");
  if (!a) return "";
  if (a === b || (c && c === d))
    return "Choose different opening and closing times.";
  if (c && (a > b || c < b || (d < c && d > a)))
    return "Enter periods in order without overlapping.";
  return "";
}
export function HoursManager({ hours }: { hours: OpeningHour[] }) {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  const today = now ? getDbDayOfWeek(now, restaurantTimeZone) : undefined;
  const status = now ? getOpenStatus(now, hours) : undefined;
  const get = (day: number) => hours.find((h) => h.day_of_week === day);
  const sources = days
    .slice(1)
    .filter((d) => get(d)?.is_closed || periods(get(d)).length);
  const [day, setDay] = useState(1);
  const [copy, setCopy] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function edit(n: number, batch = false) {
    setError("");
    setNotice("");
    setDay(n);
    setCopy(batch);
    setOpen(true);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const problem = validate(data);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (copy) await copyOpeningHoursToWeek(data);
      else await updateOpeningHour(data);
      setOpen(false);
      setNotice(
        copy
          ? "Hours copied to Tuesday through Sunday."
          : weekdayLabel(day) + " saved.",
      );
    } catch {
      setError("Could not save hours. Check the times and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Opening hours</h1>
        <span className="text-sm tabular-nums text-ink-muted">
          Berlin ·{" "}
          {now?.toLocaleTimeString("en-GB", {
            timeZone: restaurantTimeZone,
            hour: "2-digit",
            minute: "2-digit",
          }) ?? "–"}
        </span>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-admin-accent p-5 text-white">
        <div>
          <p className="text-sm font-medium opacity-90">
            Today{today !== undefined ? " · " + weekdayLabel(today) : ""}
          </p>
          <p className="mt-1 text-sm sm:text-lg font-semibold tabular-nums">
            {today === undefined ? "–" : summary(get(today)).replaceAll(" – ", "–")}
          </p>
        </div>
        {status && (
          <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink">
            <span
              className={`size-2 rounded-full ${status.state === "open" ? "bg-emerald-600" : "bg-stone-400"}`}
            />
            {status.state === "open"
              ? "Open until " + status.close
              : status.state === "closed"
                ? "Closed now"
                : "Unknown"}
          </span>
        )}
      </section>
      {notice && (
        <p role="status" className="text-sm text-emerald-800">
          {notice}
        </p>
      )}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <h2 className="font-semibold">Weekly schedule</h2>
          <AdminButton
            disabled={!sources.length}
            variant="secondary"
            onClick={() => edit(sources[0], true)}
          >
            Copy hours
          </AdminButton>
        </div>
        {days.map((n) => {
          const row = get(n),
            ranges = periods(row);
          return (
            <button
              key={n}
              type="button"
              aria-label={"Edit " + weekdayLabel(n)}
              onClick={() => edit(n)}
              className={`admin-focus-ring grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto_18px] items-center gap-2 border-t border-border px-4 py-3 text-left hover:bg-stone-50 sm:grid-cols-[1fr_2fr_18px] sm:px-5 ${n === today ? "bg-admin-accent-soft" : ""}`}
            >
              <span className="flex flex-wrap items-center gap-x-2 text-sm font-semibold sm:text-base">
                {weekdayLabel(n)}
                {n === today && (
                  <span className="rounded-full bg-admin-accent px-2 py-0.5 text-xs font-medium text-white">
                    Today
                  </span>
                )}
              </span>
              <span className="grid gap-1 text-right text-sm tabular-nums sm:grid-cols-2 sm:text-left sm:text-base">
                {ranges.length ? (
                  ranges.map((r, i) => <span key={i}>{r}</span>)
                ) : (
                  <span className="text-ink-muted">{summary(row)}</span>
                )}
              </span>
              <svg
                aria-hidden
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-ink-muted"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          );
        })}
      </section>
      <AdminSheet
        title={copy ? "Copy hours" : weekdayLabel(day)}
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        footer={
          <>
            <AdminButton
              disabled={busy}
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="hours-editor"
              variant="primary"
              pending={busy}
            >
              {copy ? "Apply to 5 days" : "Save"}
            </AdminButton>
          </>
        }
      >
        <form
          key={String(open)}
          id="hours-editor"
          onSubmit={submit}
          className="space-y-4 text-sm"
        >
          {copy ? (
            <>
              <label className="block font-medium">
                Copy from
                <select
                  className={inputClass + " mt-2"}
                  name="source_day"
                  value={day}
                  onChange={(e) => setDay(Number(e.target.value))}
                >
                  {sources.map((n) => (
                    <option key={n} value={n}>
                      {weekdayLabel(n)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="rounded-xl border border-border bg-surface p-3 font-semibold">
                {summary(get(day))}
              </div>
              <p>
                This will replace the hours for{" "}
                {days
                  .slice(1)
                  .filter((n) => n !== day)
                  .map((n) => weekdayLabel(n))
                  .join(", ")}
                . Monday stays unchanged.
              </p>
            </>
          ) : (
            <DayForm day={day} row={get(day)} />
          )}
          {error && (
            <p role="alert" className="text-red-800">
              {error}
            </p>
          )}
        </form>
      </AdminSheet>
    </div>
  );
}
