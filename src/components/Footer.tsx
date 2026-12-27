const LINKS = [
  { href: "https://j4den.com/privacy", label: "Privacy" },
  { href: "https://j4den.com/terms", label: "Terms" },
  { href: "https://j4den.com/credits", label: "Credits" },
  { href: "https://j4den.com", label: "j4den.com" },
];

export function Footer() {
  return (
    <footer
      className="no-print px-6 md:px-10 py-6 border-t flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[13px]"
      style={{ borderColor: "var(--color-border)", color: "var(--color-ink-muted)" }}
    >
      <p>Bible text: Berean Standard Bible, public domain.</p>
      <nav aria-label="Site information" className="flex flex-wrap gap-x-5">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} className="underline py-2">
            {l.label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
