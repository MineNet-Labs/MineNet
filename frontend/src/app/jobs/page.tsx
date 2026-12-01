import type { Metadata } from "next";
import { PublicShell } from "@/components/landing/PublicShell";
import { JobsBoard } from "./JobsBoard";

export const metadata: Metadata = {
  title: "Jobs at mine sites · MineNet",
  description: "Open jobs at licensed mine sites in Rwanda, with the daily pay shown upfront.",
};

export default function JobsPage() {
  return (
    <PublicShell>
      <JobsBoard />
    </PublicShell>
  );
}
