import { wallTexts } from "@/lib/data/wall/texts";

export const dynamic = "force-static";

/** The words behind each picture on the wall, loaded once the chart is up. */
export const GET = () => Response.json(wallTexts());
