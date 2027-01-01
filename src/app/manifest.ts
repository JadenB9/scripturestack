import type { MetadataRoute } from "next";
import { THEME_COLORS } from "@/lib/theme";

/** What a phone needs to open the site from its home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  const icon = (size: number) => ({ src: `/app-icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" });
  return {
    id: "/",
    name: "ScriptureStack",
    short_name: "Scripture",
    description: "The Bible with its places, times, words and cross-references.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: THEME_COLORS.light,
    theme_color: THEME_COLORS.light,
    icons: [icon(192), icon(512), { ...icon(512), purpose: "maskable" }],
  };
}
