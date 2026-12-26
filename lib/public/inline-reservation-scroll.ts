import { RESERVATION_FORM_ID } from "@/lib/public/reservation-request";

export type InlineReservationScrollAnchor = {
  scrollY: number;
  formTop: number;
};

export function captureInlineReservationScrollAnchor(): InlineReservationScrollAnchor {
  const el = document.getElementById(RESERVATION_FORM_ID);
  return {
    scrollY: window.scrollY,
    formTop: el?.getBoundingClientRect().top ?? 0,
  };
}

export function restoreInlineReservationScrollAnchor(
  anchor: InlineReservationScrollAnchor,
) {
  window.scrollTo({ top: anchor.scrollY, left: 0, behavior: "instant" });
}

/** Re-apply scroll lock while WebKit scrolls the tapped submit control into view. */
export function scheduleInlineReservationScrollRestore(
  anchor: InlineReservationScrollAnchor,
) {
  const restore = () => restoreInlineReservationScrollAnchor(anchor);
  restore();
  requestAnimationFrame(restore);
  window.setTimeout(restore, 0);
  window.setTimeout(restore, 50);
  window.setTimeout(restore, 120);
  window.setTimeout(restore, 300);
}