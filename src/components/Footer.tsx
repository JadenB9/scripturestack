import Link from "next/link";

const LINKS = [
  { href: "https://j4den.com/privacy", label: "Privacy" },
  { href: "https://j4den.com/terms", label: "Terms" },
  { href: "https://j4den.com/credits", label: "Credits" },
  { href: "https://j4den.com", label: "j4den.com" },
];

export function Footer() {
  return (
    <footer className="no-print border-t">
      <div className="small dim mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-8 px-5 py-4">
        <p>
          The Bible texts are in the public domain.{" "}
          <Link href="/sources" prefetch={false} className="link inline-block py-2 pointer-coarse:py-3">
            Sources and licenses
          </Link>
        </p>
        <nav aria-label="Site information" className="flex flex-wrap gap-x-5">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="link py-2 pointer-coarse:py-3">
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
