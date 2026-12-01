import { Suspense } from "react";
import { CustomsSidebar, CustomsTopbar } from "@/components/customs/common";
import { ClientOnly } from "@/components/inspector/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Customs officer (RRA Customs Services) portal: the last checkpoint before minerals
// leave Rwanda. Reviews export declarations, certificates, tags, weights and
// payments, then clears and signs off the border exit. Shares the MineNet data store.
export default function CustomsLayout({ children }: LayoutProps<"/customs">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <CustomsSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <CustomsTopbar />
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
