import { Suspense } from "react";
import { SignalBanner, TransportSidebar, TransportTopbar } from "@/components/transporter/common";
import { ClientOnly } from "@/components/inspector/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Licensed transporter (driver) portal: accepts trips dispatched by the company,
// takes custody at the gate, reports position and incidents on the road (offline
// first), and hands the cargo over at the destination. Shares the MineNet data store.
export default function TransporterLayout({ children }: LayoutProps<"/transporter">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <TransportSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <TransportTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>
          <ClientOnly>
            <SignalBanner />
            {children}
          </ClientOnly>
        </Suspense>
      </div>
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
