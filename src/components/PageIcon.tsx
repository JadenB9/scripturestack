import type { PageIconName } from "@/lib/places";

/** One small outline for each page, drawn on a 20 by 20 grid. */
const PATHS: Record<PageIconName, string> = {
  // three books on a shelf, one leaning
  books: "M2.5 17h15M4 17V4h3.2v13M7.2 17V6h3.2v11M12 7l3-.8 2.6 10-3 .8z",
  // two pages with lines
  compare: "M3 4h6v12H3zM11 4h6v12h-6zM5 7.5h2M5 10h2M13 7.5h2M13 10h2M13 12.5h2",
  // a page and a pencil
  notes: "M14 10.5V17H3.5V3H11M6 7h4M6 10h2.5M9.5 12.5l.5-2.3 6-6 1.8 1.8-6 6z",
  // a line with events above and below
  timeline: "M2 10h16M5 10V6M10 10v4M15 10V6M3.5 3.5h3V6h-3zM8.5 14h3v2.5h-3zM13.5 3.5h3V6h-3z",
  // a folded map
  atlas: "M2.5 5l5-2 5 2 5-2v12l-5 2-5-2-5 2zM7.5 3v12M12.5 5v12",
  // stops along a road
  walkthrough: "M5 15.5h7.5a2.75 2.75 0 0 0 0-5.5h-5a2.75 2.75 0 0 1 0-5.5H15M5 15.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM18 4.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z",
  calendar: "M3 4.5h14V17H3zM3 8.5h14M6.5 2.5v3.5M13.5 2.5v3.5M6.5 12h2M11.5 12h2",
  // arcs over a line
  references: "M2 16h16M3 16C3 .5 17 .5 17 16M3 16c0-7 6-7 6 0M9 16c0-8.5 8-8.5 8 0",
  // a speech bubble with a glass in it
  meaning: "M3 3.5h14v10.5H9L5.5 17v-3H3zM9.7 10.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM11.3 9.7l1.7 1.7",
  // a rolled scroll
  prophecy: "M5.5 6V15.5A1.75 1.75 0 0 0 7.25 17.25H15.5a1.75 1.75 0 0 0 1.75-1.75V14.5H9v1a1.75 1.75 0 0 1-1.75 1.75M5.5 6H2.75V4.75a1.75 1.75 0 0 1 3.5 0M4.5 3H13a1.75 1.75 0 0 1 1.75 1.75v9.75M8.5 7h3.5M8.5 10h3.5",
  // a torn leaf with writing
  manuscripts: "M4 3h12v11.5l-2 1.5-1.5-1.5L10.5 17 9 15l-2 2-1.5-1.8L4 16zM6.5 6.5h7M6.5 9h7M6.5 11.5h4.5",
  sources: "M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM10 9v5M10 6v.6",
  counts: "M2.5 17h15M4.5 17v-6M8.2 17V4M11.9 17V8M15.6 17v-3.5",
  // a pen nib
  styles: "M10 2.5l4.5 8L12 15H8l-2.5-4.5zM10 2.5v7M8 17.5h4M8 15v2.5M12 15v2.5M10 11.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  // an open book with a line of peaks
  profiles: "M10 5.5C8 4 5 3.5 2.5 4v11.5c2.5-.5 5.5 0 7.5 1.5 2-1.5 5-2 7.5-1.5V4C15 3.5 12 4 10 5.5zM10 5.5V17M4.5 11l1.2-2.5L7 10.5 8 8M12.2 10.5l1.2-2 1.2 1.5 1-2",
};

export function PageIcon({ name, size = 20 }: { name: PageIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="shrink-0">
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
