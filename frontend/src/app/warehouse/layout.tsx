import { Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { ClientOnly, WarehouseRules, WarehouseTopbar, warehouseNav } from "@/components/warehouse/common";
import { FormHost } from "@/components/FormHost";
import { Toaster } from "@/components/ui/Toast";
import { ConfirmHost } from "@/components/ui/Confirm";

// Warehouse portal: receiving, stock, bays, releases, holds, counts,
// receipts, depositors, fees, inspections, documents, insurance and team.
// Shares the MineNet data store until the backend exists.
export default function WarehouseLayout({ children }: LayoutProps<"/warehouse">) {
  return (
    <div className="flex min-h-screen gap-5 bg-page p-3 lg:p-4">
      <div className="hidden lg:flex">
        <Suspense fallback={<div className="w-[208px] shrink-0 rounded-[28px] bg-white" />}>
          <Sidebar items={warehouseNav} home="/warehouse" />
        </Suspense>
      </div>
      <div className="min-w-0 flex-1 space-y-5 pb-24 lg:pr-2">
        <Suspense fallback={<div className="h-12" />}>
          <WarehouseTopbar />
        </Suspense>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-[22px] bg-white" />}>
          <ClientOnly>{children}</ClientOnly>
        </Suspense>
      </div>
      <WarehouseRules />
      <FormHost />
      <ConfirmHost />
      <Toaster />
    </div>
  );
}
