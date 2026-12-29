import type { Metadata } from "next";
import { ReferenceWall } from "@/components/references/ReferenceWall";
import "@/styles/references.css";

export const metadata: Metadata = {
  title: "Cross-references",
  description:
    "The 1,189 chapters of the Bible on one long wall, with arcs between the chapters that refer to each other, drawn from 340,000 cross-references.",
};

export default function GraphPage() {
  return <ReferenceWall />;
}
