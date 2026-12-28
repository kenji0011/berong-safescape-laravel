import { useEffect } from "react";

let activeScrollLocks = 0;
let lastTouchY = 0;

function findScrollableAncestor(target: EventTarget | null): HTMLElement | null {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollable =
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      el.scrollHeight > el.clientHeight + 1;
    if (isScrollable) {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

function handleWheel(e: WheelEvent) {
  const scrollable = findScrollableAncestor(e.target);
  if (!scrollable) {
    e.preventDefault();
    return;
  }

  const atTop = scrollable.scrollTop <= 0 && e.deltaY < 0;
  const atBottom =
    scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
    e.deltaY > 0;

  if (atTop || atBottom) {
    e.preventDefault();
  }
}

function handleTouchStart(e: TouchEvent) {
  if (e.touches.length === 1) {
    lastTouchY = e.touches[0].clientY;
  }
}

function handleTouchMove(e: TouchEvent) {
  if (e.touches.length !== 1) return;
  const currentY = e.touches[0].clientY;
  const deltaY = lastTouchY - currentY; // > 0 scrolling down, < 0 scrolling up
  lastTouchY = currentY;

  const scrollable = findScrollableAncestor(e.target);
  if (!scrollable) {
    e.preventDefault();
    return;
  }

  const atTop = scrollable.scrollTop <= 0 && deltaY < 0;
  const atBottom =
    scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
    deltaY > 0;

  if (atTop || atBottom) {
    e.preventDefault();
  }
}

function lockScroll() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (activeScrollLocks === 0) {
    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (scrollbarWidth > 0) {
      html.style.paddingRight = `${scrollbarWidth}px`;
    }
    html.classList.add("modal-scroll-locked");
    html.style.overflow = "hidden";
    html.style.overflowY = "hidden";
    body.style.overflow = "hidden";
    body.style.overflowY = "hidden";

    window.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    window.addEventListener("touchstart", handleTouchStart, { passive: true, capture: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false, capture: true });
  }
  activeScrollLocks += 1;
}

function unlockScroll() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  activeScrollLocks = Math.max(0, activeScrollLocks - 1);
  if (activeScrollLocks === 0) {
    const html = document.documentElement;
    const body = document.body;
    html.classList.remove("modal-scroll-locked");
    html.style.paddingRight = "";
    html.style.overflow = "";
    html.style.overflowY = "";
    body.style.overflow = "";
    body.style.overflowY = "";

    window.removeEventListener("wheel", handleWheel, { capture: true });
    window.removeEventListener("touchstart", handleTouchStart, { capture: true });
    window.removeEventListener("touchmove", handleTouchMove, { capture: true });
  }
}

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [locked]);
}
