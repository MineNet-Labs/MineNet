import type { Metadata } from "next";
import { ExplorerOverview } from "./ExplorerOverview";

export const metadata: Metadata = {
  title: "On-chain explorer · MineNet",
  description: "MineNet lots, passports, listings and sites, read live from Base Sepolia.",
};

export default function ExplorerPage() {
  return <ExplorerOverview />;
}
