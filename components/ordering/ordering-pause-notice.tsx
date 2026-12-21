"use client";

export function OrderingPauseNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="border-b border-status-warning-border bg-status-warning-bg px-4 py-2.5 text-status-warning-text sm:px-6 sm:py-3"
    >
      <p className="mx-auto max-w-3xl text-center text-sm font-medium leading-relaxed whitespace-pre-wrap">
        {message}
      </p>
    </div>
  );
}