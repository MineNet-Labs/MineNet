import { Suspense } from "react";
import { AdminSidebar, AdminTopbar } from "@/components/admin/common";
import { ClientOnly } from "@/components/inspector/common";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Protocol admin portal (MineNetRegistry admin, a multisig): creates regulators
// under their institution, sets which institution licenses each role, and
// watches network activity. It never licenses participants itself.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <AdminSidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <AdminTopbar />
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
