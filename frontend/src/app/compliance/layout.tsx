import { Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { ComplianceTopbar, complianceNav } from "@/components/compliance/common";
import { FormHost } from "@/components/FormHost";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Compliance & oversight portal (auditor): inspections, verification, cases,
// audit trails, facilities, documents and reports. Shares the MineNet data store.
export default function ComplianceLayout({ children }: LayoutProps<"/compliance">) {
  return (
    <div className="flex min-h-screen bg-[#fbfcfb]">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="h-screen w-[260px] shrink-0 border-r border-gray-100 bg-white" />}>
          <Sidebar items={complianceNav} home="/compliance" />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-6 px-4 pb-24 lg:px-8">
        <Suspense fallback={<div className="h-16" />}>
          <ComplianceTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>{children}</Suspense>
      </div>
      <FormHost />
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
