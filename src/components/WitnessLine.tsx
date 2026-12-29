/** The five witnesses on one line of time, each drawn as what it is. */

const W = 1040;
const START = -300;
const END = 1700;
const x = (year: number) => 20 + ((year - START) / (END - START)) * (W - 40);

const Scroll = () => (
  <g>
    <path d="M-34-22h62v44h-62z" fill="var(--paper)" />
    <path d="M-24-12h42M-24-4h42M-24 4h42M-24 12h30" stroke="var(--ink-3)" />
    <path d="M-40-27h9v54h-9zM26-27h9v54h-9z" fill="var(--paper)" />
    <path d="M-35.5-33v6M-35.5 27v6M30.5-33v6M30.5 27v6" strokeWidth="2.5" />
  </g>
);

/** An open codex with its columns of writing. */
const Codex = ({ columns }: { columns: number }) => (
  <g>
    <path d="M0-22c-10-7-26-8-38-5v48c12-3 28-2 38 5 10-7 26-8 38-5v-48c-12-3-28-2-38 5z" fill="var(--paper)" />
    <path d="M0-22v48" />
    {[-1, 1].map((side) =>
      Array.from({ length: columns }, (_, c) => {
        const w = 28 / columns;
        const left = side < 0 ? -34 + c * w : 6 + c * w;
        return (
          <path
            key={`${side}${c}`}
            d={[-16, -10, -4, 2, 8, 14].map((y) => `M${left} ${y}h${w - 2.5}`).join("")}
            stroke="var(--ink-3)"
          />
        );
      }),
    )}
  </g>
);

const Printed = () => (
  <g>
    <path d="M-19-28h38v56h-38z" fill="var(--paper)" />
    <path d="M-13-22h26v12h-26z" fill="var(--red-fill)" stroke="none" />
    <path d="M-13-4h26M-13 3h26M-13 10h26M-13 17h16" stroke="var(--ink-3)" />
  </g>
);

const ITEMS = [
  { id: "dss", name: "Dead Sea Scrolls", from: -250, to: 68, at: -91, y: 58, art: <Scroll /> },
  { id: "sinaiticus", name: "Sinaiticus", from: 330, to: 360, at: 445, y: 58, art: <Codex columns={4} /> },
  { id: "vaticanus", name: "Vaticanus", from: 300, to: 350, at: 255, y: 58, art: <Codex columns={3} /> },
  { id: "masoretic", name: "Leningrad Codex", from: 1006, to: 1010, at: 1008, y: 58, art: <Codex columns={3} /> },
  { id: "textus-receptus", name: "Textus Receptus", from: 1516, to: 1633, at: 1574, y: 58, art: <Printed /> },
];

export function WitnessLine() {
  return (
    <div className="mb-10 overflow-x-auto" tabIndex={0} role="group" aria-label="The five witnesses on a line of time">
      <svg viewBox={`0 0 ${W} 170`} className="block w-full min-w-[720px] max-sm:min-w-[1040px]" fontSize="13">
        <path d={`M${x(START)} 126H${x(END)}`} stroke="var(--ink)" />
        {[-200, 1, 200, 400, 600, 800, 1000, 1200, 1400, 1600].map((year) => (
          <g key={year}>
            <path d={`M${x(year)} 126v5`} stroke="var(--ink)" />
            <text x={x(year)} y="146" textAnchor="middle" fill="var(--ink-2)">
              {year < 0 ? `${-year} BC` : `AD ${year}`}
            </text>
          </g>
        ))}
        {ITEMS.map((m) => (
          <a key={m.id} href={`#${m.id}`} className="group">
            <rect x={x(m.at) - 52} y="0" width="104" height="124" fill="transparent" />
            <rect x={x(m.from)} y="121" width={Math.max(4, x(m.to) - x(m.from))} height="10" fill="var(--red)" />
            <path d={`M${x(m.at)} 92L${x((m.from + m.to) / 2)} 120`} stroke="var(--rule-2)" />
            <g transform={`translate(${x(m.at)} ${m.y})`} fill="none" stroke="var(--ink)" strokeLinejoin="round">
              {m.art}
            </g>
            <text
              x={x(m.at)}
              y="15"
              textAnchor="middle"
              className="serif fill-[var(--ink)] group-hover:fill-[var(--red)]"
              fontSize="15"
            >
              {m.name}
            </text>
          </a>
        ))}
      </svg>
    </div>
  );
}
