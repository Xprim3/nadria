"use client";

export function OrderingPauseNotice({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="border-b border-amber-300/80 bg-amber-50 px-4 py-2.5 text-amber-950 sm:px-6 sm:py-3"
    >
      <p className="mx-auto max-w-3xl text-center text-[0.8125rem] font-medium leading-relaxed whitespace-pre-wrap sm:text-sm">
        {message}
      </p>
    </div>
  );
}