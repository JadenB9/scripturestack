import assert from "node:assert/strict";
import { test } from "node:test";
import { comesFrom } from "./search-engine";
import { claimedSearchEngine, headOf, visitor } from "./visitors";

const EDGE =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1";
const GOOGLE = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const ask = (ua: string, more: Record<string, string> = {}, search = false) =>
  visitor(new Headers({ "user-agent": ua, ...more }), search);
const browser = { "sec-fetch-mode": "navigate", "accept-language": "en-US" };

test("people get in, whatever they browse with", () => {
  for (const ua of [EDGE, IPHONE, "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0"]) {
    assert.equal(ask(ua, browser), "person");
  }
  // older Safaris and the browsers inside apps don't add Sec-Fetch-*
  assert.equal(ask(IPHONE.replace("Version/26.1", "Version/15.6"), { "accept-language": "en" }), "person");
  assert.equal(ask(IPHONE.replace(/Version\S+ /, "").replace(/ Safari\S+/, ""), { "accept-language": "en" }), "person");
});

test("programs don't", () => {
  for (const ua of ["", "curl/8.17.0", "python-requests/2.32", "node", "Mozilla/5.0 (compatible; GPTBot/1.3)", EDGE.replace("Chrome/", "HeadlessChrome/")]) {
    assert.equal(ask(ua, browser), "program", ua);
  }
  assert.equal(ask(EDGE, { "accept-language": "en" }), "program");
  assert.equal(ask(EDGE, { "sec-fetch-mode": "navigate" }), "program");
});

test("search engines when they are who they say, and link previews", () => {
  assert.equal(ask(GOOGLE), "program");
  assert.equal(ask(GOOGLE, {}, true), "search");
  assert.equal(ask("curl/8.17.0", {}, true), "program");
  assert.equal(ask("Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)"), "preview");
  assert.equal(ask("WhatsApp/2.23.20.0"), "preview");
});

test("a search engine's address leads to its name and back", async () => {
  const names: Record<string, string[]> = { "1.1.1.1": ["crawl-1.googlebot.com"], "2.2.2.2": ["crawl-1.googlebot.com"], "3.3.3.3": ["evilgooglebot.com"] };
  const lookUp = {
    reverse: async (ip: string) => names[ip] ?? Promise.reject(new Error("ENOTFOUND")),
    resolve4: async () => ["1.1.1.1"],
    resolve6: async () => [],
  } as unknown as Parameters<typeof comesFrom>[2];
  const google = claimedSearchEngine(GOOGLE)!;
  assert.equal(await comesFrom("1.1.1.1", google, lookUp), true);
  for (const ip of ["2.2.2.2", "3.3.3.3", "4.4.4.4"]) assert.equal(await comesFrom(ip, google, lookUp), false, ip);
});

test("of a page, a preview gets the head without its scripts and nothing of the text", () => {
  const html = `<html><head><meta charSet="utf-8"/><title>Genesis 1</title><script>var a=1</script><meta property="og:image" content="/x.png"/><link rel="stylesheet" href="/a.css"/><link rel="canonical" href="https://x/"/></head><body>In the beginning</body></html>`;
  const head = headOf(html);
  for (const has of ["<title>Genesis 1</title>", "og:image", "canonical"]) assert.ok(head.includes(has), has);
  for (const not of ["script", "stylesheet", "In the beginning"]) assert.ok(!head.includes(not), not);
});
