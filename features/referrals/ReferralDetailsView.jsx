import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Avatar from "@/components/common/Avatar";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import DataTable from "@/components/common/DataTable";
import { POINTS_TRANSACTIONS, REFERRALS } from "@/lib/mockData";
import { formatDate } from "@/utils/formatters";

export default function ReferralDetailsView({ referralId }) {
  const referral = REFERRALS.find((r) => r.id === referralId);

  if (!referral) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Referral record not found
        </p>
        <Link href="/referrals">
          <Button variant="secondary">Back to Referrals</Button>
        </Link>
      </div>
    );
  }

  const relatedHistory = POINTS_TRANSACTIONS.filter(
    (t) =>
      t.studentId === referral.referringStudentId &&
      t.activity.toLowerCase().includes("referral")
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title={`Referral ${referral.id}`}
        subtitle={`Student referral relationship and reward log for code ${referral.code}.`}
        actions={
          <Link href="/referrals">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Referrals
            </Button>
          </Link>
        }
      />

      {/* Relationship Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Referral Code</p>
            <p className="font-mono text-base font-semibold text-violet-700">
              {referral.code}
            </p>
          </div>
          <StatusBadge status={referral.status} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-slate-50 rounded-xl p-4 border border-slate-100">
          <Link
            href={`/students/${referral.referringStudentId}`}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-white transition-colors"
          >
            <Avatar name={referral.referringStudentName} />
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                Referring Student
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {referral.referringStudentName}
              </p>
              <p className="text-xs text-slate-500">
                {referral.referringStudentId}
              </p>
            </div>
          </Link>

          <div className="flex flex-col items-center justify-center text-center py-2">
            <ArrowRight className="w-5 h-5 text-violet-600 hidden md:block" />
            <span className="mt-1 px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold">
              {referral.pointsAwarded} pts awarded
            </span>
          </div>

          <Link
            href={`/students/${referral.referredStudentId}`}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-white transition-colors"
          >
            <Avatar name={referral.referredStudentName} />
            <div>
              <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                Referred Student
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {referral.referredStudentName}
              </p>
              <p className="text-xs text-slate-500">
                {referral.referredStudentId}
              </p>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm pt-2">
          <div>
            <p className="text-xs text-slate-500">Registration Date</p>
            <p className="font-medium text-slate-900 mt-0.5">
              {formatDate(referral.registrationDate)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Admitted Program</p>
            <p className="font-medium text-slate-900 mt-0.5">
              {referral.program}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Reward Status</p>
            <p className="font-medium text-slate-900 mt-0.5">
              {referral.status}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">
          Referral Reward History
        </h2>
        <DataTable
          columns={[
            { key: "id", header: "Transaction ID" },
            { key: "activity", header: "Activity" },
            {
              key: "pointsEarned",
              header: "Points Earned",
              render: (r) => (
                <span className="font-semibold text-emerald-600">
                  +{r.pointsEarned}
                </span>
              ),
            },
            {
              key: "date",
              header: "Date",
              render: (r) => formatDate(r.date),
            },
            { key: "description", header: "Description" },
          ]}
          data={relatedHistory}
          emptyTitle="No reward transactions logged yet"
          emptyDescription="Points transactions for this referral will appear here once admission is completed."
        />
      </div>
    </div>
  );
}
