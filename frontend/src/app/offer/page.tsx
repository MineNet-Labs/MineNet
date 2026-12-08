import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { OfferView } from "./OfferView";

// A private sale offer, opened from the link its signer sent.
export default function OfferPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <OfferView />
    </Suspense>
  );
}
