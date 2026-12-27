import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** The picture a shared link shows. Satori draws it: flex boxes and inline styles only. */

export const OG_SIZE = { width: 1200, height: 630 };

const INK = "#1b1b18";
const GREY = "#51514b";
const RED = "#9f1b2b";

const font = (file: string) => readFile(join(/* turbopackIgnore: true */ process.cwd(), "data/og", file));
let fonts: Promise<[Buffer, Buffer]> | undefined;

export async function ogCard({ title, text, note }: { title: string; text: string; note?: string }) {
  fonts ??= Promise.all([font("regular.ttf"), font("bold.ttf")]);
  const [regular, bold] = await fonts;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#fcfcfa",
        color: INK,
        padding: "70px 80px 56px",
        fontFamily: "Stack Serif",
      }}
    >
      <svg width="70" height="250" viewBox="0 0 70 250" style={{ position: "absolute", right: 90, top: 0 }}>
        <path d="M0 0H70V250L35 215L0 250Z" fill={RED} />
      </svg>
      <div style={{ display: "flex", fontSize: title.length > 16 ? 96 : 124, lineHeight: 1.05, maxWidth: 900 }}>
        {title}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 34,
          fontSize: text.length > 120 ? 40 : 46,
          lineHeight: 1.4,
          maxWidth: 960,
        }}
      >
        {text}
      </div>
      <div style={{ display: "flex", flexGrow: 1 }} />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: `2px solid ${INK}`,
          paddingTop: 22,
          fontSize: 27,
        }}
      >
        <div style={{ display: "flex", fontWeight: 700 }}>ScriptureStack</div>
        <div style={{ display: "flex", color: GREY }}>{note ?? "scripturestack.j4den.com"}</div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Stack Serif", data: regular, weight: 400 },
        { name: "Stack Serif", data: bold, weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000" },
    },
  );
}
