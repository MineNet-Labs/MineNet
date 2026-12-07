import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { ReceiptView } from "./ReceiptView";

// A delivery receipt, verified against IPFS and the chain in the browser.
export default function ReceiptPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ReceiptView />
    </Suspense>
  );
}
