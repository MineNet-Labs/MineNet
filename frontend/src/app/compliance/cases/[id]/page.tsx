import { Suspense } from "react";
import { CaseDetail } from "./CaseDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><CaseDetail /></Suspense>;
}
