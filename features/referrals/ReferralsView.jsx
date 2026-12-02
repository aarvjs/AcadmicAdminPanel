"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Share2 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Input from "@/components/common/Input";
import { REFERRALS } from "@/lib/mockData";
import { formatDate } from "@/utils/formatters";

export default function ReferralsView() {
  const [referralRewardsEnabled, setReferralRewardsEnabled] = useState(true);
  const [referralPoints, setReferralPoints] = useState("20");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = REFERRALS.filter(
    (r) => statusFilter === "All" || r.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral Management"
        subtitle="Track referring and referred students, referral codes, and configure referral point rewards."
      />

      {/* Referral Configuration Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Referral Program Configuration
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Control referral eligibility and default points awarded per verified admission.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="w-44">
            <Input
              label="Reward Points"
              type="number"
              min="0"
              value={referralPoints}
              onChange={(e) => setReferralPoints(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 pt-5 cursor-pointer">
            <input
              type="checkbox"
              checked={referralRewardsEnabled}
              onChange={(e) => setReferralRewardsEnabled(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-violet-600"
            />
            <span>
              {referralRewardsEnabled ? "Rewards Enabled" : "Rewards Disabled"}
            </span>
          </label>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Showing <strong>{filtered.length}</strong> referral records
        </p>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          aria-label="Filter referrals by status"
        >
          <option value="All">All Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending Admission">Pending Admission</option>
        </select>
      </div>

      <DataTable
        columns={[
          { key: "id", header: "Referral ID" },
          {
            key: "code",
            header: "Referral Code",
            render: (r) => (
              <span className="font-mono text-xs font-semibold text-violet-700">
                {r.code}
              </span>
            ),
          },
          {
            key: "referringStudentName",
            header: "Referring Student",
            render: (r) => (
              <Link
                href={`/students/${r.referringStudentId}`}
                className="font-medium text-slate-900 hover:text-violet-700"
              >
                {r.referringStudentName}
              </Link>
            ),
          },
          {
            key: "referredStudentName",
            header: "Referred Student",
            render: (r) => (
              <Link
                href={`/students/${r.referredStudentId}`}
                className="font-medium text-slate-900 hover:text-violet-700"
              >
                {r.referredStudentName}
              </Link>
            ),
          },
          {
            key: "registrationDate",
            header: "Registration Date",
            render: (r) => formatDate(r.registrationDate),
          },
          {
            key: "pointsAwarded",
            header: "Reward Points",
            render: (r) => `${r.pointsAwarded} pts`,
          },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: "actions",
            header: "Details",
            align: "right",
            render: (r) => (
              <Link
                href={`/referrals/${r.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
              >
                <Eye className="w-3.5 h-3.5" />
                View
              </Link>
            ),
          },
        ]}
        data={filtered}
      />
    </div>
  );
}
