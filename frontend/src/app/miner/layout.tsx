import { Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { Assistant } from "@/components/layout/Assistant";
import { LicenceBanner } from "@/components/layout/LicenceBanner";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { FormHost } from "@/components/FormHost";
import { SectionTabs } from "@/components/layout/SectionTabs";
import { AutoPayroll } from "@/components/wallet/AutoPayroll";

// Sidebar and Topbar read the current path, so on dynamic routes
// (e.g. /miner/mining-sites/[id]) they stream in inside Suspense.
// Below the lg breakpoint the sidebar is replaced by the Topbar's menu button.
export default function MinerLayout({ children }: LayoutProps<"/miner">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <Sidebar />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <Topbar />
        </Suspense>
        <LicenceBanner />
        <Suspense>
          <SectionTabs />
        </Suspense>
        <Suspense>
          <RoleGuard>{children}</RoleGuard>
        </Suspense>
      </div>
      <Suspense>
        <Assistant />
      </Suspense>
      <AutoPayroll />
      <FormHost />
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
