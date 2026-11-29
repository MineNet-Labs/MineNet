import { Suspense } from "react";
import { OrderDetail } from "./OrderDetail";

export default function Page() {
  return <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}><OrderDetail /></Suspense>;
}
