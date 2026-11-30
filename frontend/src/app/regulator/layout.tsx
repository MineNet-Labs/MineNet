import { Suspense } from "react";
import { RegulatorSidebar, RegulatorTopbar } from "@/components/regulator/common";
import { ClientOnly } from "@/components/inspector/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Government regulator inspector (RMB) portal: oversight of every licensed
// concession in the inspector's districts. Reads operational records; writes only
// regulatory outcomes. Shares the MineNet data store with the other portals.
export default function RegulatorLayout({ children }: LayoutProps<"/regulator">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <RegulatorSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <RegulatorTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>
          <ClientOnly>{children}</ClientOnly>
        </Suspense>
      </div>
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
