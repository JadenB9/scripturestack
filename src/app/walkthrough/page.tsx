import type { Metadata } from "next";
import { Walkthrough } from "@/components/Walkthrough";
import { WALKTHROUGH } from "@/lib/data/walkthrough";

export const metadata: Metadata = {
  title: "Walkthrough",
  description: `${WALKTHROUGH.length} events of the Bible in the order they happened, each with its place on the map and its passage.`,
};

export default function WalkthroughPage() {
  return <Walkthrough />;
}
