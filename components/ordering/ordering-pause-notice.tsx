"use client";

export function OrderingPauseNotice({ message }: { message: string }) {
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