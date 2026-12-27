"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getLastRead, type LastRead } from "@/lib/last-read";
import { readHref, refLabel } from "@/lib/reference";

/** The ribbon: where you left off, or the first page. */
export function ContinueReading() {
  const [last, setLast] = useState<LastRead | null>(null);
  useEffect(() => setLast(getLastRead()), []);
  const to = last ?? { book: "Genesis", chapter: 1 };
  return (
    <Link
      href={readHref(to)}
      className="group inline-flex items-stretch bg-[var(--red-fill)] pl-5 pr-3 text-[var(--on-red)]"
    >
      <span className="py-2.5 pr-2">
        {last ? "Continue with" : "Start with"} <span className="serif text-[1.15rem]">{refLabel(to)}</span>
      </span>
      <svg
        viewBox="0 0 12 44"
        preserveAspectRatio="none"
        className="-mr-3 w-[13px] bg-[var(--paper)]"
        aria-hidden="true"
      >
        <path d="M0 0h12L3.5 22 12 44H0z" fill="var(--red-fill)" />
      </svg>
    </Link>
  );
}
