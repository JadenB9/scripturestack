import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

/** Code and fonts that reach the browser. Their licenses want to travel with them. */
const PARTS: Array<[name: string, file: string]> = [
  ["Next.js", "node_modules/next/license.md"],
  ["React", "node_modules/react/LICENSE"],
  ["React DOM", "node_modules/react-dom/LICENSE"],
  ["Scheduler", "node_modules/scheduler/LICENSE"],
  ["Gentium Book Plus (served as Stack Serif)", "src/fonts/OFL-gentium.txt"],
  ["Atkinson Hyperlegible Next", "src/fonts/OFL-atkinson.txt"],
];

/** Read while the site is built, so it always fits the versions in use. */
export async function GET() {
  const texts = await Promise.all(
    PARTS.map(async ([name, file]) => {
      const text = await readFile(join(/* turbopackIgnore: true */ process.cwd(), file), "utf8");
      return `${name}\n${"=".repeat(name.length)}\n\n${text.replace(/\r\n/g, "\n").trim()}\n`;
    }),
  );
  return new Response(texts.join("\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
