import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { LEGACY_THEME_STORAGE_KEY, THEME_COLORS, THEME_STORAGE_KEY } from "@/lib/theme";

const serif = localFont({
  src: [
    { path: "../fonts/stack-serif-regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/stack-serif-italic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/stack-serif-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-stack-serif",
  adjustFontFallback: "Times New Roman",
});
const greek = localFont({
  src: "../fonts/stack-serif-regular-greek.woff2",
  variable: "--font-stack-greek",
  preload: false,
  declarations: [{ prop: "unicode-range", value: "U+0370-03FF, U+1F00-1FFF" }],
});
const ui = localFont({ src: "../fonts/atkinson-next.woff2", weight: "200 800", variable: "--font-ui" });

const DESCRIPTION =
  "Read the Bible in five public-domain translations, search it by meaning, look up the Hebrew and Greek, and follow it on maps and a timeline.";

export const metadata: Metadata = {
  title: { default: "ScriptureStack", template: "%s · ScriptureStack" },
  description: DESCRIPTION,
  metadataBase: new URL("https://scripturestack.j4den.com"),
  // "./" is the address of the page itself, without what is searched for
  alternates: { canonical: "./" },
  // No title or description here: a shared link then shows those of its own page
  openGraph: { siteName: "ScriptureStack", type: "website" },
  twitter: { card: "summary_large_image" },
  // The name under the icon on a phone's home screen; the whole one is too long there
  appleWebApp: { title: "Scripture" },
  // Safari would turn years and Strong's numbers into phone numbers
  formatDetection: { telephone: false, date: false, address: false, email: false },
  // The site has a dark look of its own. The Dark Reader extension would paint over its colors.
  other: { "darkreader-lock": "true" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

// Sets the saved theme before the first paint. It repeats applyTheme() from
// lib/theme.ts because an inline script can't import.
const themeScript = `
(function(){
  try {
    var t = localStorage.getItem('${THEME_STORAGE_KEY}') || localStorage.getItem('${LEGACY_THEME_STORAGE_KEY}');
    var d = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = t === 'dark' || t === 'light' ? t : (d ? 'dark' : 'light');
    var h = document.documentElement;
    h.classList.toggle('dark', mode === 'dark');
    h.setAttribute('data-theme', mode);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      metas[i].removeAttribute('media');
      metas[i].setAttribute('content', mode === 'dark' ? '${THEME_COLORS.dark}' : '${THEME_COLORS.light}');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${greek.variable} ${ui.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
