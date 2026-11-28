import { Suspense } from "react";
import { FacilityDetail } from "./FacilityDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><FacilityDetail /></Suspense>;
}
