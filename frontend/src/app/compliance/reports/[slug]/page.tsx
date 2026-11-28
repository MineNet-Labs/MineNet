

import { Suspense } from "react";
import { ReportView } from "@/components/ReportView";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><ReportView base="/compliance/reports" /></Suspense>;
}
