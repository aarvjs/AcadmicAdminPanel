import { Suspense } from "react";
import ReferralDetailsView from "@/features/referrals/ReferralDetailsView";

async function ReferralDetailsLoader({ params }) {
  const { id } = await params;
  return <ReferralDetailsView referralId={id} />;
}

export default function ReferralDetailsPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      }
    >
      <ReferralDetailsLoader params={params} />
    </Suspense>
  );
}
