import { Suspense } from "react";
import PurchaseDetailsView from "@/features/purchases/PurchaseDetailsView";

async function PurchaseDetailsLoader({ params }) {
  const { id } = await params;
  return <PurchaseDetailsView purchaseId={id} />;
}

export default function PurchaseDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      }
    >
      <PurchaseDetailsLoader params={params} />
    </Suspense>
  );
}
