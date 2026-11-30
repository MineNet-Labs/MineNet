import { Suspense } from "react";
import { TradeSidebar, TradeTopbar } from "@/components/trade/common";
import { FormHost } from "@/components/FormHost";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Trade & Commerce portal: marketplace, listings, buyer requests, offers,
// B2B contracts, orders and settlements. Seller and buyer workspaces share
// the same commercial records. Uses the MineNet data store until the backend exists.
export default function TradeLayout({ children }: LayoutProps<"/trade">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <TradeSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <TradeTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>{children}</Suspense>
      </div>
      <FormHost />
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
