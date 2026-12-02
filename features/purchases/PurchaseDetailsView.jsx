import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import { PURCHASES } from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/utils/formatters";

export default function PurchaseDetailsView({ purchaseId }) {
  const purchase = PURCHASES.find((p) => p.id === purchaseId);

  if (!purchase) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Purchase record not found
        </p>
        <Link href="/purchases">
          <Button variant="secondary">Back to Purchases</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title={`Purchase ${purchase.id}`}
        subtitle="Complete payment, enrollment, and reward points record."
        actions={
          <Link href="/purchases">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Purchases
            </Button>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Course Purchased</p>
            <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
              {purchase.courseName}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={purchase.paymentStatus} />
            <StatusBadge status={purchase.enrollmentStatus} />
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Student Name</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              <Link
                href={`/students/${purchase.studentId}`}
                className="text-violet-700 hover:underline"
              >
                {purchase.studentName} ({purchase.studentId})
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Student Email</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              {purchase.studentEmail}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Purchase Date</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              {formatDate(purchase.purchaseDate)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Payment Method</dt>
            <dd className="font-medium text-slate-900 mt-0.5">
              {purchase.paymentMethod}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Course Price</dt>
            <dd className="text-base font-semibold text-slate-900 mt-0.5">
              {formatCurrency(purchase.price)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Reward Points Credited</dt>
            <dd className="text-base font-semibold text-violet-700 mt-0.5">
              {purchase.rewardPointsAwarded} pts
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
