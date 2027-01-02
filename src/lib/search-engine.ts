import { resolve4, resolve6, reverse } from "node:dns/promises";

const SECONDS = 1000;
const known = new Map<string, { yes: boolean; until: number }>();

/** Google, Bing and Apple say to check their name this way: the address leads to a name of theirs, and that name back to the address. */
export async function comesFrom(ip: string, theirs: RegExp, lookUp = { reverse, resolve4, resolve6 }): Promise<boolean> {
  const before = known.get(ip);
  if (before && before.until > Date.now()) return before.yes;
  const look = async () => {
    for (const name of await lookUp.reverse(ip)) {
      if (!theirs.test(name)) continue;
      const back = await (ip.includes(":") ? lookUp.resolve6(name) : lookUp.resolve4(name));
      if (back.includes(ip)) return true;
    }
    return false;
  };
  const late = new Promise<false>((done) => setTimeout(done, 3 * SECONDS, false).unref?.());
  const yes = await Promise.race([look().catch(() => false), late]);
  if (known.size > 500) known.clear();
  known.set(ip, { yes, until: Date.now() + (yes ? 3600 : 60) * SECONDS });
  return yes;
}
