import { Suspense } from "react";
import { VerificationDetail } from "./VerificationDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><VerificationDetail /></Suspense>;
}
