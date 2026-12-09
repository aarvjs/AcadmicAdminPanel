"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { fetchCollection } from "@/lib/services/adminFirestoreService";
import { formatCurrency, formatDate, formatNumber } from "@/utils/formatters";
import {
  Users,
  ShoppingBag,
  Coins,
  Gift,
} from "lucide-react";

const REPORT_TABS = [
  { id: "registrations", label: "Student Registrations" },
  { id: "purchases", label: "Course Purchases" },
  { id: "referrals", label: "Referrals" },
  { id: "points", label: "Points Distribution" },
  { id: "attendance", label: "Attendance" },
  { id: "tasks", label: "Task Completion" },
  { id: "redemptions", label: "Prize Redemptions" },
];

export default function ReportsView() {
  const [activeTab, setActiveTab] = useState("registrations");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    students: [],
    purchases: [],
    referrals: [],
    transactions: [],
    attendance: [],
    submissions: [],
    redemptions: [],
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [
          students,
          purchases,
          referrals,
          transactions,
          attendance,
          submissions,
          redemptions,
        ] = await Promise.all([
          fetchCollection("students"),
          fetchCollection("coursePurchases"),
          fetchCollection("referrals"),
          fetchCollection("pointTransactions"),
          fetchCollection("attendance", "date"),
          fetchCollection("taskSubmissions"),
          fetchCollection("redemptions"),
        ]);
        if (!active) return;
        setData({
          students,
          purchases,
          referrals,
          transactions,
          attendance,
          submissions,
          redemptions,
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const totalRevenue = data.purchases.reduce(
    (sum, p) => sum + Number(p.amountPaid ?? p.price ?? 0),
    0
  );
  const totalPointsIssued = data.transactions.reduce(
    (sum, t) => sum + Number(t.pointsEarned || 0),
    0
  );
  const approvedTasks = data.submissions.filter(
    (s) => s.status === "Approved"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Reports"
        subtitle="Live operational reports generated directly from Firestore collections."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Registrations"
          value={formatNumber(data.students.length)}
          icon={Users}
          accent="violet"
        />
        <StatCard
          label="Purchase Revenue"
          value={formatCurrency(totalRevenue)}
          subtext={`${data.purchases.length} orders`}
          icon={ShoppingBag}
          accent="emerald"
        />
        <StatCard
          label="Points Distributed"
          value={formatNumber(totalPointsIssued)}
          subtext={`${data.referrals.length} referrals`}
          icon={Coins}
          accent="amber"
        />
        <StatCard
          label="Tasks & Redemptions"
          value={`${approvedTasks} / ${data.redemptions.length}`}
          subtext="Approved tasks / Prize requests"
          icon={Gift}
          accent="blue"
        />
      </div>

      <div className="border-b border-slate-200 flex gap-2 overflow-x-auto">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "registrations" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "name", header: "Student" },
            { key: "email", header: "Email" },
            { key: "program", header: "Program" },
            {
              key: "registrationDate",
              header: "Registered",
              render: (r) => formatDate(r.registrationDate),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status || "Active"} />,
            },
          ]}
          data={data.students}
        />
      )}

      {activeTab === "purchases" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "id", header: "Order ID" },
            { key: "studentName", header: "Student" },
            { key: "courseName", header: "Course" },
            { key: "paymentMethod", header: "Method" },
            {
              key: "amountPaid",
              header: "Amount",
              render: (r) => formatCurrency(r.amountPaid ?? r.price ?? 0),
            },
            {
              key: "paymentStatus",
              header: "Status",
              render: (r) => <StatusBadge status={r.paymentStatus || "Paid"} />,
            },
          ]}
          data={data.purchases}
        />
      )}

      {activeTab === "referrals" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "code", header: "Code" },
            { key: "referringStudentName", header: "Referrer" },
            { key: "referredStudentName", header: "Referred" },
            {
              key: "pointsAwarded",
              header: "Points",
              render: (r) => `${r.pointsAwarded || 0} pts`,
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={data.referrals}
        />
      )}

      {activeTab === "points" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "studentId", header: "Student ID" },
            { key: "activity", header: "Activity" },
            {
              key: "pointsEarned",
              header: "Credited",
              render: (r) => (r.pointsEarned ? `+${r.pointsEarned}` : "-"),
            },
            {
              key: "pointsDeducted",
              header: "Debited",
              render: (r) => (r.pointsDeducted ? `-${r.pointsDeducted}` : "-"),
            },
            {
              key: "createdAtIso",
              header: "Date",
              render: (r) => formatDate(r.createdAtIso),
            },
          ]}
          data={data.transactions}
        />
      )}

      {activeTab === "attendance" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "studentName", header: "Student" },
            { key: "course", header: "Course" },
            { key: "date", header: "Date" },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={data.attendance}
        />
      )}

      {activeTab === "tasks" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "studentName", header: "Student" },
            { key: "taskTitle", header: "Task" },
            {
              key: "pointsAwarded",
              header: "Points",
              render: (r) => `${r.pointsAwarded || 0} pts`,
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={data.submissions}
        />
      )}

      {activeTab === "redemptions" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "studentName", header: "Student" },
            { key: "prizeName", header: "Prize" },
            {
              key: "requiredPoints",
              header: "Points",
              render: (r) => `${r.requiredPoints} pts`,
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={data.redemptions}
        />
      )}
    </div>
  );
}
