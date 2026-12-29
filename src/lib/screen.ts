import { useEffect } from "react";

/** The same line as the `beside` variant in globals.css: panels stand next to the text or the map. */
export const SIDE_BY_SIDE = "(min-width: 64rem), ((min-width: 40rem) and (max-height: 500px))";
export const sideBySide = () => window.matchMedia(SIDE_BY_SIDE).matches;

/** Whether the main pointer is a finger, which needs more room and has no hover */
export const byTouch = () => window.matchMedia("(pointer: coarse)").matches;

/** Sent when the keyboard of a phone has opened or closed */
export const KEYBOARD = "ss-keyboard";
export const keyboardOpen = () => "keyboard" in document.documentElement.dataset;

/**
 * How much of the page a keyboard on the screen leaves in view, or null while there is
 * none. A pinch makes the view smaller too, but then its scale is not 1.
 */
export function seenAbove(view: { height: number; offsetTop: number; scale: number }, page: number, typing: boolean) {
  if (!typing || view.scale > 1.05 || page - view.height < 120) return null;
  return { top: Math.round(view.offsetTop), height: Math.round(view.height) };
}

/**
 * The keyboard lies over the page and the page isn't told. While it is open, <html> has
 * data-keyboard, and --seen and --seen-top say which part of the page is still in view.
 */
export function useKeyboard() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const html = document.documentElement;
    const read = () => {
      const el = document.activeElement;
      const typing = !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName);
      const seen = seenAbove(view, html.clientHeight, typing);
      const was = keyboardOpen();
      if (seen) {
        html.style.setProperty("--seen", `${seen.height}px`);
        html.style.setProperty("--seen-top", `${seen.top}px`);
        html.dataset.keyboard = "";
      } else delete html.dataset.keyboard;
      if (was !== !!seen) window.dispatchEvent(new Event(KEYBOARD));
    };
    view.addEventListener("resize", read);
    view.addEventListener("scroll", read);
    return () => {
      view.removeEventListener("resize", read);
      view.removeEventListener("scroll", read);
    };
  }, []);
}
