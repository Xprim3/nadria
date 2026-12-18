type BodyInlineStyles = {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
  paddingRight: string;
};

let lockCount = 0;
let savedScrollY = 0;
let savedStyles: BodyInlineStyles | null = null;
let scrollRestorePending = false;

export function isBodyScrollLockActive(): boolean {
  return lockCount > 0 || scrollRestorePending;
}

function restoreScrollPositionInstant(scrollY: number) {
  const html = document.documentElement;
  const previousScrollBehavior = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";

  window.scrollTo({ top: scrollY, left: 0, behavior: "instant" });
  html.scrollTop = scrollY;
  document.body.scrollTop = scrollY;

  html.style.scrollBehavior = previousScrollBehavior;
}

/** Ref-counted iOS-safe page scroll lock. Call the returned function to release. */
export function acquireBodyScrollLock(): () => void {
  lockCount += 1;
  if (lockCount === 1) {
    savedScrollY = window.scrollY;
    const body = document.body;
    savedStyles = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      paddingRight: body.style.paddingRight,
    };

    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`;
    }

    body.style.position = "fixed";
    body.style.top = `-${savedScrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
  }

  return () => {
    if (lockCount <= 0) return;
    lockCount -= 1;
    if (lockCount !== 0 || !savedStyles) return;

    const body = document.body;
    const scrollY = savedScrollY;
    scrollRestorePending = true;

    body.style.position = savedStyles.position;
    body.style.top = savedStyles.top;
    body.style.left = savedStyles.left;
    body.style.right = savedStyles.right;
    body.style.width = savedStyles.width;
    body.style.overflow = savedStyles.overflow;
    body.style.paddingRight = savedStyles.paddingRight;
    savedStyles = null;

    restoreScrollPositionInstant(scrollY);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollRestorePending = false;
      });
    });
  };
}