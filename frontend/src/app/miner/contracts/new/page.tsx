import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { NewAgreement } from "./NewAgreement";

// Propose a contract: a full page (counterparty → terms → documents → review & sign).
export default function NewAgreementPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <NewAgreement />
    </Suspense>
  );
}
