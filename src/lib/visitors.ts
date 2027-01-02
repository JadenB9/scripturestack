// Who may read the site: people, search engines and the previews of shared links. Programs that copy
// websites are turned away (proxy.ts). It goes by what a program can't help showing: its name, and the
// headers every browser adds by itself. One that runs a real browser gets past it.

export type Visitor = "person" | "search" | "preview" | "program";

type Headers = { get(name: string): string | null };

// Each says by its name where its computers are, and search-engine.ts looks that up.
const SEARCH: [RegExp, RegExp][] = [
  [/googlebot|google-inspectiontool/i, /\.(googlebot|google)\.com$/],
  [/bingbot|adidxbot/i, /\.search\.msn\.com$/],
  [/applebot/i, /\.applebot\.apple\.com$/],
];

const PREVIEW =
  /facebookexternalhit|twitterbot|discordbot|slackbot|slack-imgproxy|linkedinbot|^whatsapp\/|telegrambot|redditbot|pinterestbot|skypeuripreview|mastodon|bluesky|cardyb/i;

// Programs that call themselves Mozilla too. (Cubot makes phones.)
const PROGRAM =
  /compatible;|(?<!cu)bot\b|crawl|spider|slurp|scrap|headless|phantomjs|lighthouse|archive|-user\b|externalagent|externalfetcher|googleother|preview|python|curl|wget/i;

/** Where the computers of the search engine are that a visitor claims to be, or null. */
export function claimedSearchEngine(ua: string): RegExp | null {
  return SEARCH.find(([name]) => name.test(ua))?.[1] ?? null;
}

/** Whether this browser adds Sec-Fetch-* to all it asks for: Chrome since 76, Firefox 90, Safari 16.4. */
function addsFetchHeaders(ua: string): boolean {
  if (/\bChrome\//.test(ua)) return true;
  const firefox = /\bFirefox\/(\d+)/.exec(ua);
  if (firefox) return Number(firefox[1]) >= 90;
  const safari = /\bVersion\/(\d+\.\d+).*\bSafari\//.exec(ua);
  return !!safari && Number(safari[1]) >= 16.4;
}

/** `isSearchEngine`: whether the address the request came from was looked up and belongs to it. */
export function visitor(headers: Headers, isSearchEngine = false): Visitor {
  const ua = headers.get("user-agent") ?? "";
  if (PREVIEW.test(ua)) return "preview";
  if (claimedSearchEngine(ua)) return isSearchEngine ? "search" : "program";
  if (!ua.startsWith("Mozilla/5.0 (") || PROGRAM.test(ua)) return "program";
  if (addsFetchHeaders(ua) && !headers.get("sec-fetch-mode")) return "program";
  if (!headers.get("accept-language")) return "program";
  return "person";
}

/** Of a page, only what a shared link shows: its title, its description and where its picture is. */
export function headOf(html: string): string {
  // Next can send a page's title after its head, and a drawing has a <title> too
  const kept = html
    .replace(/<(script|svg)[\s\S]*?<\/\1>/gi, "")
    .match(/<title[^>]*>[\s\S]*?<\/title>|<meta\s[^>]*>|<link\s[^>]*rel="(?:canonical|icon)"[^>]*>/gi);
  return `<!DOCTYPE html><html lang="en"><head>${(kept ?? []).join("")}</head><body></body></html>`;
}
