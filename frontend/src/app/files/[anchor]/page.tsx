import { Suspense } from "react";
import { PageSpinner } from "@/components/ui/Spinner";
import { FilesView } from "./FilesView";

// The files behind an on-chain hash: fetched from IPFS, checked against the hash, decrypted for whoever may read them.
export default function FilesPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <FilesView />
    </Suspense>
  );
}
