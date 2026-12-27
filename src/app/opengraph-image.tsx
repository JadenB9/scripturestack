import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "ScriptureStack, a Bible to read, search and study";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    title: "ScriptureStack",
    text: "The whole Bible to read, search and study, with its Hebrew and Greek words, maps, manuscripts and old commentaries.",
  });
}
