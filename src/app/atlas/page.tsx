import type { Metadata } from "next";
import { Atlas } from "@/components/Atlas";
import { JOURNEYS, LOCATIONS } from "@/lib/data/locations";

export const metadata: Metadata = {
  title: "Atlas",
  description:
    `${LOCATIONS.length} places of the Bible and ${JOURNEYS.length} journeys on one map, ` +
    "stop by stop, with the passages for each.",
};

export default function AtlasPage() {
  return <Atlas />;
}
