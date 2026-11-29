import { Suspense } from "react";
import { ContractDetail } from "./ContractDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><ContractDetail /></Suspense>;
}
