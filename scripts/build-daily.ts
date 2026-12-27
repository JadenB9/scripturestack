/**
 * Looks up the verses for the front page.
 *
 *   npx tsx scripts/build-daily.ts
 *
 * Writes src/lib/data/daily-verses.json: [book, chapter, verse, to, text].
 */
import { writeFileSync } from "node:fs";
import { loadChapter, loadVerses } from "../src/lib/bible";
import { parseReference } from "../src/lib/reference";

const LIST = `
Gen 1:1; Gen 1:27; Gen 8:22; Gen 28:16; Gen 50:20; Ex 14:14; Ex 15:2; Ex 33:14; Lev 19:18; Num 6:24-26; Deut 6:4-5; Deut 8:3; Deut 31:8; Deut 33:27;
Josh 1:9; Josh 24:15; Ruth 1:16; 1 Sam 2:2; 1 Sam 16:7; 2 Sam 22:31; 1 Kings 8:23; 1 Chr 16:34; 2 Chr 7:14; Neh 8:10; Esther 4:14; Job 19:25; Job 28:28; Job 42:2;
Ps 1:1-2; Ps 4:8; Ps 8:3-4; Ps 16:11; Ps 18:2; Ps 19:1; Ps 19:14; Ps 23:1-3; Ps 23:4; Ps 24:1; Ps 27:1; Ps 27:14; Ps 30:5; Ps 34:8; Ps 34:18; Ps 37:4; Ps 40:1-2; Ps 42:1; Ps 46:1; Ps 46:10; Ps 51:10; Ps 55:22; Ps 56:3; Ps 62:1; Ps 63:1; Ps 84:10; Ps 90:12; Ps 91:1; Ps 95:6-7; Ps 100:4-5; Ps 103:11-12; Ps 118:24; Ps 119:105; Ps 121:1-2; Ps 126:5; Ps 127:1; Ps 130:5; Ps 133:1; Ps 139:14; Ps 139:23-24; Ps 143:8; Ps 145:18; Ps 147:3; Ps 150:6;
Prov 3:5-6; Prov 4:23; Prov 15:1; Prov 16:9; Prov 17:17; Prov 18:10; Prov 27:17; Eccl 3:1; Eccl 4:9-10; Eccl 12:13; Song 8:7;
Isa 6:3; Isa 9:2; Isa 9:6; Isa 26:3; Isa 30:21; Isa 40:8; Isa 40:31; Isa 41:10; Isa 43:2; Isa 53:5; Isa 55:6; Isa 55:8-9; Isa 58:10; Jer 6:16; Jer 17:7-8; Jer 29:11; Jer 31:3; Jer 33:3; Lam 3:22-23; Ezek 36:26; Dan 12:3; Hos 6:3; Joel 2:13; Amos 5:24; Jonah 2:2; Mic 6:8; Mic 7:8; Nah 1:7; Hab 3:17-18; Zeph 3:17; Hag 2:4; Zech 4:6; Mal 4:2;
Matt 5:3; Matt 5:9; Matt 5:14; Matt 5:44; Matt 6:21; Matt 6:33; Matt 7:7; Matt 7:12; Matt 11:28-30; Matt 18:20; Matt 22:37-39; Matt 28:20; Mark 4:39; Mark 9:24; Mark 10:45; Mark 12:43; Luke 1:37; Luke 2:14; Luke 6:31; Luke 6:36; Luke 12:32; Luke 15:20; Luke 19:10; Luke 24:32;
John 1:1; John 1:5; John 1:14; John 3:16; John 6:35; John 8:12; John 8:32; John 10:10; John 10:11; John 11:25; John 13:34-35; John 14:6; John 14:27; John 15:5; John 15:13; John 16:33; John 20:29; Acts 1:8; Acts 4:12; Acts 17:28; Acts 20:35;
Rom 1:16; Rom 5:1; Rom 5:8; Rom 8:1; Rom 8:28; Rom 8:38-39; Rom 10:9; Rom 12:2; Rom 12:12; Rom 12:21; Rom 15:13; 1 Cor 2:9; 1 Cor 10:13; 1 Cor 10:31; 1 Cor 13:4-5; 1 Cor 13:12; 1 Cor 13:13; 1 Cor 15:57; 1 Cor 16:14; 2 Cor 1:3-4; 2 Cor 4:16; 2 Cor 4:18; 2 Cor 5:7; 2 Cor 5:17; 2 Cor 9:7; 2 Cor 12:9; Gal 2:20; Gal 5:22-23; Gal 6:2; Gal 6:9; Eph 2:8-9; Eph 2:10; Eph 3:20-21; Eph 4:2; Eph 4:32; Eph 6:11; Phil 1:6; Phil 2:3; Phil 4:4; Phil 4:6-7; Phil 4:8; Phil 4:13; Col 1:17; Col 3:12; Col 3:23; 1 Thess 5:16-18; 2 Thess 3:3; 1 Tim 4:12; 1 Tim 6:6; 2 Tim 1:7; 2 Tim 3:16-17; 2 Tim 4:7; Titus 3:5; Heb 4:12; Heb 4:16; Heb 10:23; Heb 11:1; Heb 12:1; Heb 13:8; James 1:5; James 1:17; James 1:19; James 1:22; James 4:8; 1 Pet 1:3; 1 Pet 3:15; 1 Pet 5:7; 2 Pet 3:9; 1 John 1:9; 1 John 3:1; 1 John 4:7-8; 1 John 4:18; 1 John 4:19; Jude 24-25; Rev 1:8; Rev 3:20; Rev 21:4; Rev 21:5; Rev 22:17`;

const rows: Array<[string, number, number, number, string]> = [];
for (const typed of LIST.split(";").map((s) => s.trim())) {
  const at = parseReference(typed);
  if (!at?.verse) throw new Error(`can't read ${typed}`);
  const to = at.end ?? at.verse;
  const verses = (await loadVerses(at.book, at.chapter)).filter((v) => v.verse >= at.verse! && v.verse <= to);
  if (verses.length !== to - at.verse + 1) throw new Error(`missing verses in ${typed}`);
  let text = verses.map((v) => v.text).join(" ");
  if (at.book === "Psalms" && at.verse === 1) {
    // "A Psalm of David." belongs to verse 1 in the BSB.
    const [kind, , title] = (await loadChapter(at.book, at.chapter)).b.find(([k]) => /^[mpq]/.test(k))!;
    if (kind === "m" && typeof title === "string")
      text = text
        .replace(title.trim(), "")
        .replace(/^\s*A song\.\s*/i, "")
        .trim();
  }
  text = text.replace(/[,;:\u2014]$/, "");
  // Quotation marks that open or close outside the passage look like mistakes.
  const count = (ch: string) => text.split(ch).length - 1;
  if (count("“") > count("”") && text.startsWith("“")) text = text.slice(1);
  if (count("”") > count("“") && text.endsWith("”")) text = text.slice(0, -1);
  if (/^“[^“”]*”$/.test(text)) text = text.slice(1, -1);
  rows.push([at.book, at.chapter, at.verse, to, text]);
}

// Spread the books through the year instead of going from Genesis to Revelation.
const step = 97;
const spread = rows.map((_, i) => rows[(i * step) % rows.length]);
if (new Set(spread).size !== rows.length) throw new Error("the step shares a factor with the length");
writeFileSync("src/lib/data/daily-verses.json", `[\n${spread.map((r) => JSON.stringify(r)).join(",\n")}\n]\n`);
console.log(`${rows.length} verses`);
process.exit(0);
