import { Suspense } from "react";
import { InspectionDetail } from "./InspectionDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><InspectionDetail /></Suspense>;
}
