import type { TextualVariant } from "@/lib/data/manuscripts";

/** The readings of one variant with the manuscripts behind each. */
export function Readings({ variant }: { variant: TextualVariant }) {
  return (
    <dl className="grid gap-4">
      {variant.readings.map((r) => (
        <div key={r.label}>
          <dt className="font-semibold">{r.label}</dt>
          <dd>
            <p className={r.quotedFrom ? "serif text-[1.08rem] leading-normal" : ""}>
              {r.text}
              {r.quotedFrom && (
                <span className="small faint font-[family-name:var(--sans)]"> {r.quotedFrom.translation}</span>
              )}
            </p>
            <p className="small dim mt-1">{r.witnesses.join(", ")}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
