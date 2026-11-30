import { Suspense } from "react";
import { InsurerSidebar, InsurerTopbar } from "@/components/insurer/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Insurer portal. Shares the MineNet data store with the miner portal until
// the backend exists.
export default function InsurerLayout({ children }: LayoutProps<"/insurer">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <InsurerSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <InsurerTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>{children}</Suspense>
      </div>
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
