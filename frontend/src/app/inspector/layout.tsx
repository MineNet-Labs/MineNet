import { Suspense } from "react";
import { ClientOnly, InspectorSidebar, InspectorTopbar } from "@/components/inspector/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Site inspector portal: the company's inspector seat verifies shift output,
// worker onboarding, site reactivation and mineral lots before they count or
// move. Shares the MineNet data store with the other portals.
export default function InspectorLayout({ children }: LayoutProps<"/inspector">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <InspectorSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <InspectorTopbar />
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
