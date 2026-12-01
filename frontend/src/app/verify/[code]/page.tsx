import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { VerifySignature } from "./VerifySignature";

// The code comes from the URL and the signature records live in the browser,
// so the check renders client-side inside a Suspense boundary.
export default function VerifySignaturePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <VerifySignature />
    </Suspense>
  );
}
