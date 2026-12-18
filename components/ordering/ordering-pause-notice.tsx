"use client";

export function OrderingPauseNotice({
  message,
  variant,
}: {
  message: string;
  variant: "page" | "sheet";
}) {
  if (variant === "page") {
    return (
      <div
        role="status"
        className="border-b border-red-900/35 bg-amber-200 px-4 py-3.5 text-red-950 shadow-[inset_0_-1px_0_rgba(127,29,29,0.08)] sm:px-6 sm:py-4"
      >
        <p className="mx-auto max-w-3xl text-center text-sm font-semibold leading-relaxed whitespace-pre-wrap sm:text-base">
          {message}
        </p>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="mb-3 rounded-xl border border-red-900/30 bg-amber-200/95 px-3 py-2.5 text-red-950"
    >
      <p className="text-xs font-semibold leading-snug whitespace-pre-wrap sm:text-sm">
        {message}
      </p>
    </div>
  );
}