import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { LotView } from "./LotView";

// The lot is read from the subgraph in the browser, so the page renders client-side.
export default function ExplorerLotPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <LotView />
    </Suspense>
  );
}
