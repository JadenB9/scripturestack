import type { Metadata } from "next";
import { Atlas } from "@/components/Atlas";

export const metadata: Metadata = {
  title: "Atlas",
  description: "Fifty places of the Bible and twelve journeys on one map, with the passages set in each.",
};

export default function AtlasPage() {
  return <Atlas />;
}
