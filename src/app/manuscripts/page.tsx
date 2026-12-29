import type { Metadata } from "next";
import { VariantList } from "@/components/VariantList";
import { WitnessLine } from "@/components/WitnessLine";
import { MANUSCRIPTS, VARIANTS } from "@/lib/data/manuscripts";

export const metadata: Metadata = {
  title: "Manuscripts",
  description:
    "Five witnesses to the text of the Bible, from the Dead Sea Scrolls to the first printed Greek, and seven places where they differ.",
};

export default function ManuscriptsPage() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Manuscripts</h1>
        <p>
          No original of any book of the Bible survives. What we read rests on copies, and the copies don’t agree
          everywhere.
        </p>
      </header>
      <WitnessLine />
      <section className="mb-16">
        {MANUSCRIPTS.map((m) => (
          <article
            key={m.id}
            id={m.id}
            className="grid scroll-mt-6 gap-x-10 gap-y-2 border-t py-6 md:grid-cols-[15rem_1fr]"
          >
            <div>
              <h2 className="text-[1.45rem]">{m.name}</h2>
              <p className="dim">{m.dateRange}</p>
            </div>
            <div>
              <p>{m.description}</p>
              <dl className="small dim mt-3 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1">
                <dt>Language</dt>
                <dd>{m.language}</dd>
                <dt>Contains</dt>
                <dd>{m.contains}</dd>
                <dt>Kept in</dt>
                <dd>{m.locationToday}</dd>
              </dl>
              <a href={m.digitizationUrl} className="link mt-2 inline-block py-1.5 pointer-coarse:py-2.5">
                See the pages
              </a>
            </div>
          </article>
        ))}
      </section>
      <section>
        <h2 className="h2">Where they differ</h2>
        <p className="dim mb-5 mt-1 max-w-[40rem]">
          Seven well-known places. The older reading is not always certain, and no teaching hangs on any of them alone.
        </p>
        <VariantList variants={VARIANTS} />
      </section>
    </div>
  );
}
