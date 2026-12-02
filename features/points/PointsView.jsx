"use client";

import { useState } from "react";
import { Coins, SlidersHorizontal, Users, Pencil, Power } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import Avatar from "@/components/common/Avatar";
import {
  DASHBOARD_METRICS,
  POINTS_RULES,
  POINTS_TRANSACTIONS,
  STUDENTS,
} from "@/lib/mockData";
import { formatDate, formatNumber } from "@/utils/formatters";

const TABS = [
  { id: "rules", label: "Points Configuration" },
  { id: "adjust", label: "Manual Adjustment" },
  { id: "history", label: "Transaction History" },
  { id: "balances", label: "Student Balances" },
];

export default function PointsView() {
  const [activeTab, setActiveTab] = useState("rules");
  const [rules, setRules] = useState(POINTS_RULES);
  const [transactions, setTransactions] = useState(POINTS_TRANSACTIONS);
  const [studentBalances, setStudentBalances] = useState(STUDENTS);

  const [editingRule, setEditingRule] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    activityName: "",
    points: "",
    description: "",
    enabled: true,
  });

  const [adjustForm, setAdjustForm] = useState({
    studentId: STUDENTS[0].id,
    action: "add",
    points: "",
    reason: "",
  });
  const [adjustError, setAdjustError] = useState("");
  const [confirmAdjustOpen, setConfirmAdjustOpen] = useState(false);

  const toggleRule = (id) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const openEditRule = (rule) => {
    setEditingRule(rule);
    setRuleForm({
      activityName: rule.activityName,
      points: String(rule.points),
      description: rule.description,
      enabled: rule.enabled,
    });
  };

  const saveRule = (e) => {
    e.preventDefault();
    if (!editingRule || !ruleForm.activityName.trim()) return;
    setRules((prev) =>
      prev.map((r) =>
        r.id === editingRule.id
          ? {
              ...r,
              activityName: ruleForm.activityName,
              points: Number(ruleForm.points) || 0,
              description: ruleForm.description,
              enabled: ruleForm.enabled,
            }
          : r
      )
    );
    setEditingRule(null);
  };

  const handleOpenAdjustConfirm = (e) => {
    e.preventDefault();
    const pts = Number(adjustForm.points);
    if (!pts || pts <= 0) {
      setAdjustError("Enter a valid positive number of points");
      return;
    }
    if (!adjustForm.reason.trim()) {
      setAdjustError("Please enter a reason for this adjustment");
      return;
    }
    setAdjustError("");
    setConfirmAdjustOpen(true);
  };

  const applyManualAdjustment = () => {
    const pts = Number(adjustForm.points);
    const targetStudent = studentBalances.find(
      (s) => s.id === adjustForm.studentId
    );
    if (!targetStudent) return;

    setStudentBalances((prev) =>
      prev.map((s) =>
        s.id === targetStudent.id
          ? {
              ...s,
              totalPoints:
                adjustForm.action === "add"
                  ? s.totalPoints + pts
                  : Math.max(0, s.totalPoints - pts),
            }
          : s
      )
    );

    const newTxn = {
      id: `TXN-${510 + transactions.length}`,
      studentId: targetStudent.id,
      studentName: targetStudent.name,
      activity:
        adjustForm.action === "add"
          ? "Manual Credit (Preview)"
          : "Manual Deduction (Preview)",
      pointsEarned: adjustForm.action === "add" ? pts : 0,
      pointsDeducted: adjustForm.action === "deduct" ? pts : 0,
      date: "2025-11-28",
      description: adjustForm.reason.trim(),
    };

    setTransactions((prev) => [newTxn, ...prev]);
    setAdjustForm({ ...adjustForm, points: "", reason: "" });
    setConfirmAdjustOpen(false);
    setActiveTab("history");
  };

  const selectedStudent = studentBalances.find(
    (s) => s.id === adjustForm.studentId
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Points Management"
        subtitle="Configure point-earning rules, apply manual adjustments, and audit transaction history."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Points Distributed"
          value={formatNumber(DASHBOARD_METRICS.totalPointsDistributed)}
          icon={Coins}
          accent="violet"
        />
        <StatCard
          label="Configured Rules"
          value={`${rules.filter((r) => r.enabled).length} / ${rules.length}`}
          subtext="Active earning rules"
          icon={SlidersHorizontal}
          accent="emerald"
        />
        <StatCard
          label="Tracked Students"
          value={studentBalances.length}
          subtext="With live UI points balance"
          icon={Users}
          accent="blue"
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-2 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "rules" && (
        <DataTable
          columns={[
            {
              key: "category",
              header: "Category",
              render: (r) => (
                <span className="px-2.5 py-1 rounded-md bg-violet-50 text-violet-700 text-xs font-medium">
                  {r.category}
                </span>
              ),
            },
            {
              key: "activityName",
              header: "Activity Name",
              render: (r) => (
                <div>
                  <p className="font-medium text-slate-900">{r.activityName}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>
                </div>
              ),
            },
            {
              key: "points",
              header: "Points Awarded",
              render: (r) => (
                <span className="font-semibold text-slate-900">
                  {r.points} pts
                </span>
              ),
            },
            {
              key: "enabled",
              header: "Status",
              render: (r) => (
                <StatusBadge status={r.enabled ? "Active" : "Inactive"} />
              ),
            },
            {
              key: "actions",
              header: "Actions",
              align: "right",
              render: (r) => (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditRule(r)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                    title="Configure rule"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleRule(r.id)}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      r.enabled
                        ? "text-emerald-600 hover:bg-emerald-50"
                        : "text-slate-400 hover:bg-slate-100"
                    }`}
                    title={r.enabled ? "Disable rule" : "Enable rule"}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              ),
            },
          ]}
          data={rules}
        />
      )}

      {activeTab === "adjust" && (
        <div className="max-w-2xl bg-white rounded-xl border border-slate-200 p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            Manual Points Adjustment
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Select a student, specify whether to add or deduct points, and provide an audit reason.
          </p>

          <form onSubmit={handleOpenAdjustConfirm} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Select Student
              </label>
              <select
                value={adjustForm.studentId}
                onChange={(e) =>
                  setAdjustForm({ ...adjustForm, studentId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {studentBalances.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id}) — Current: {s.totalPoints} pts
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Adjustment Type
                </label>
                <select
                  value={adjustForm.action}
                  onChange={(e) =>
                    setAdjustForm({ ...adjustForm, action: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  <option value="add">Add Points (+)</option>
                  <option value="deduct">Deduct Points (-)</option>
                </select>
              </div>
              <Input
                label="Points Amount"
                type="number"
                min="1"
                placeholder="e.g. 15"
                value={adjustForm.points}
                onChange={(e) =>
                  setAdjustForm({ ...adjustForm, points: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Reason / Remarks
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Mock technical interview distinction or attendance correction"
                value={adjustForm.reason}
                onChange={(e) =>
                  setAdjustForm({ ...adjustForm, reason: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
              />
            </div>

            {adjustError && (
              <p className="text-xs text-rose-600">{adjustError}</p>
            )}

            <div className="pt-2 flex justify-end">
              <Button type="submit">Review Adjustment</Button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "history" && (
        <DataTable
          columns={[
            {
              key: "studentName",
              header: "Student",
              render: (r) => (
                <div>
                  <p className="font-medium text-slate-900">{r.studentName}</p>
                  <p className="text-xs text-slate-500">{r.studentId}</p>
                </div>
              ),
            },
            { key: "activity", header: "Activity" },
            {
              key: "pointsEarned",
              header: "Earned",
              render: (r) =>
                r.pointsEarned > 0 ? (
                  <span className="font-semibold text-emerald-600">
                    +{r.pointsEarned}
                  </span>
                ) : (
                  "-"
                ),
            },
            {
              key: "pointsDeducted",
              header: "Deducted",
              render: (r) =>
                r.pointsDeducted > 0 ? (
                  <span className="font-semibold text-rose-600">
                    -{r.pointsDeducted}
                  </span>
                ) : (
                  "-"
                ),
            },
            {
              key: "date",
              header: "Date",
              render: (r) => formatDate(r.date),
            },
            { key: "description", header: "Description" },
          ]}
          data={transactions}
        />
      )}

      {activeTab === "balances" && (
        <DataTable
          columns={[
            {
              key: "name",
              header: "Student",
              render: (r) => (
                <div className="flex items-center gap-3">
                  <Avatar name={r.name} size="sm" />
                  <div>
                    <p className="font-medium text-slate-900">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.id}</p>
                  </div>
                </div>
              ),
            },
            { key: "program", header: "Program" },
            {
              key: "totalPoints",
              header: "Current Balance",
              render: (r) => (
                <span className="font-semibold text-violet-700">
                  {r.totalPoints} pts
                </span>
              ),
            },
            {
              key: "status",
              header: "Account Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={studentBalances}
        />
      )}

      {/* Edit Rule Modal */}
      <Modal
        open={Boolean(editingRule)}
        onClose={() => setEditingRule(null)}
        title="Configure Points Rule"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingRule(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-rule-form">
              Save Rule
            </Button>
          </>
        }
      >
        <form id="edit-rule-form" onSubmit={saveRule} className="space-y-4">
          <Input
            label="Activity Name"
            value={ruleForm.activityName}
            onChange={(e) =>
              setRuleForm({ ...ruleForm, activityName: e.target.value })
            }
          />
          <Input
            label="Points Awarded"
            type="number"
            min="0"
            value={ruleForm.points}
            onChange={(e) =>
              setRuleForm({ ...ruleForm, points: e.target.value })
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={ruleForm.description}
              onChange={(e) =>
                setRuleForm({ ...ruleForm, description: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={ruleForm.enabled}
              onChange={(e) =>
                setRuleForm({ ...ruleForm, enabled: e.target.checked })
              }
              className="rounded border-slate-300 text-violet-600"
            />
            <span>Rule enabled</span>
          </label>
        </form>
      </Modal>

      {/* Confirmation Modal for Manual Adjustment */}
      <Modal
        open={confirmAdjustOpen}
        onClose={() => setConfirmAdjustOpen(false)}
        title="Confirm Points Adjustment"
        description="Preview adjustment in the local UI session."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmAdjustOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={applyManualAdjustment}>Confirm & Apply</Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-slate-700">
          <p>
            <strong>Student:</strong> {selectedStudent?.name} (
            {selectedStudent?.id})
          </p>
          <p>
            <strong>Action:</strong>{" "}
            {adjustForm.action === "add" ? "Add" : "Deduct"}{" "}
            <span className="font-semibold text-violet-700">
              {adjustForm.points} points
            </span>
          </p>
          <p>
            <strong>Reason:</strong> {adjustForm.reason}
          </p>
        </div>
      </Modal>
    </div>
  );
}
