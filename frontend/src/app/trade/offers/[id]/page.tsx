import { Suspense } from "react";
import { OfferDetail } from "./OfferDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><OfferDetail /></Suspense>;
}
