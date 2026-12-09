"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Share2 } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  approvePendingReferralViaAdmin,
  fetchCollection,
  fetchSettingsBundle,
  saveSettingsDoc,
} from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

export default function ReferralsView() {
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [referralRewardsEnabled, setReferralRewardsEnabled] = useState(true);
  const [referralPoints, setReferralPoints] = useState("20");
  const [savingConfig, setSavingConfig] = useState(false);
  const [approvingId, setApprovingId] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const loadData = async () => {
    const [refRows, studentRows, settings] = await Promise.all([
      fetchCollection("referrals"),
      fetchCollection("students"),
      fetchSettingsBundle(),
    ]);

    const existingIds = new Set(refRows.map((r) => r.referredStudentId || r.id));
    const derivedPending = studentRows
      .filter((s) => s.pendingReferralCode && !existingIds.has(s.id))
      .map((s) => ({
        id: s.id,
        code: s.pendingReferralCode,
        referringStudentId: "",
        referringStudentName: "Pending Verification",
        referredStudentId: s.id,
        referredStudentName: s.name || s.email || s.id,
        createdAtIso: s.registrationDate || s.createdAtIso,
        pointsAwarded: 0,
        status: "Pending",
      }));

    return {
      rows: [...derivedPending, ...refRows],
      settings,
    };
  };

  useEffect(() => {
    let active = true;
    loadData()
      .then(({ rows, settings }) => {
        if (!active) return;
        setReferrals(rows);
        if (settings?.rewards) {
          setReferralRewardsEnabled(
            settings.rewards.referralRewardsEnabled !== false
          );
          if (settings.rewards.referralRewardPoints !== undefined) {
            setReferralPoints(String(settings.rewards.referralRewardPoints));
          }
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load referrals.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleApproveReferral = async (row) => {
    try {
      setError("");
      setApprovingId(row.id);
      await approvePendingReferralViaAdmin({
        referredStudentId: row.referredStudentId || row.id,
        referralCode: row.code,
      });
      const { rows } = await loadData();
      setReferrals(rows);
    } catch (err) {
      setError(err?.message || "Failed to credit referral points.");
    } finally {
      setApprovingId("");
    }
  };

  const saveConfig = async () => {
    setSavingConfig(true);
    try {
      await saveSettingsDoc("rewards", {
        referralRewardsEnabled,
        referralRewardPoints: Number(referralPoints) || 0,
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const filtered = referrals.filter(
    (r) => statusFilter === "All" || r.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Referral Management"
        subtitle="Track referring and referred students, referral codes, and configure referral point rewards."
      />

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
              Control referral eligibility and reward points awarded per verified admission.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="w-40">
            <Input
              label="Reward Points"
              type="number"
              min="0"
              value={referralPoints}
              onChange={(e) => setReferralPoints(e.target.value)}
            />
          </div>
          <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 pb-2 cursor-pointer">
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
          <Button onClick={saveConfig} disabled={savingConfig}>
            {savingConfig ? "Saving..." : "Save Rule"}
          </Button>
        </div>
      </div>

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
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
          <option value="Recorded">Recorded</option>
        </select>
      </div>

      <DataTable
        loading={loading}
        error={error}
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
            render: (r) =>
              r.referringStudentId ? (
                <Link
                  href={`/students/${r.referringStudentId}`}
                  className="font-medium text-slate-900 hover:text-violet-700"
                >
                  {r.referringStudentName}
                </Link>
              ) : (
                <span className="text-xs text-slate-500">
                  {r.referringStudentName || "Pending Lookup"}
                </span>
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
            key: "createdAtIso",
            header: "Registration Date",
            render: (r) => formatDate(r.createdAtIso),
          },
          {
            key: "pointsAwarded",
            header: "Reward Points",
            render: (r) => `${r.pointsAwarded || 0} pts`,
          },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: "actions",
            header: "Actions",
            align: "right",
            render: (r) => (
              <div className="inline-flex items-center justify-end gap-2">
                {r.status === "Pending" && (
                  <Button
                    size="sm"
                    onClick={() => handleApproveReferral(r)}
                    disabled={approvingId === r.id}
                  >
                    {approvingId === r.id ? "Crediting..." : "Approve & Credit"}
                  </Button>
                )}
                <Link
                  href={`/referrals/${r.id}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-violet-700 hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View
                </Link>
              </div>
            ),
          },
        ]}
        data={filtered}
      />
    </div>
  );
}
