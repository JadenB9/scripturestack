/** Small things the atlas and the walkthrough share: both are clicked through step by step. */

export function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg width="9" height="14" viewBox="0 0 9 14" aria-hidden="true" className="shrink-0">
      <path
        d={back ? "M7.5 1.5 2 7l5.5 5.5" : "M1.5 1.5 7 7l-5.5 5.5"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Whether a key press is meant for the steps, and not for a field, a list of tabs or a dialog */
export function steppingKey(e: KeyboardEvent) {
  const el = e.target as HTMLElement;
  return !(
    /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    document.querySelector("dialog[open]")
  );
}

export const smoothly = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

const scrollsItself = (panel: HTMLElement) => getComputedStyle(panel).overflowY === "auto";

/** Goes to the start of a panel that has new contents. On a phone it lies on the page, below the map. */
export function toTop(panel: HTMLElement | null) {
  if (!panel) return;
  if (scrollsItself(panel)) {
    panel.scrollTo({ top: 0 });
    return;
  }
  const map = document.querySelector(".atlas-map")?.getBoundingClientRect();
  const past = panel.getBoundingClientRect().top - (map?.height ?? 0);
  if (past < 0) window.scrollBy({ top: past });
}

/** Scrolls just far enough to show an element, in its panel or, on a phone, on the page below the map. */
export function reveal(el: Element | null | undefined, panel: HTMLElement | null) {
  if (!el || !panel) return;
  const box = el.getBoundingClientRect();
  const scrolls = scrollsItself(panel);
  const map = document.querySelector(".atlas-map")?.getBoundingClientRect();
  const top = scrolls ? panel.getBoundingClientRect().top + 16 : (map?.height ?? 0) + 12;
  const bottom = (scrolls ? panel.getBoundingClientRect().bottom : window.innerHeight) - 72;
  const by = box.top < top ? box.top - top : box.bottom > bottom ? box.bottom - bottom : 0;
  if (by) (scrolls ? panel : window).scrollBy({ top: by, behavior: smoothly() });
}
