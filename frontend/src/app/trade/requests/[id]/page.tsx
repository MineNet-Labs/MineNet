import { Suspense } from "react";
import { RequestDetail } from "./RequestDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><RequestDetail /></Suspense>;
}
