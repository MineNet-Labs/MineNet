import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { AddressView } from "./AddressView";

// The account is read from the subgraph in the browser, so the page renders client-side.
export default function ExplorerAddressPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <AddressView />
    </Suspense>
  );
}
