"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Phone, MapPin, Share2, Coins } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Avatar from "@/components/common/Avatar";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import DataTable from "@/components/common/DataTable";
import {
  fetchStudentById,
  fetchStudentSubRecords,
} from "@/lib/services/adminFirestoreService";
import { formatCurrency, formatDate } from "@/utils/formatters";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "courses", label: "Courses & Purchases" },
  { id: "attendance", label: "Attendance History" },
  { id: "points", label: "Points & Rewards" },
];

export default function StudentDetailsView({ studentId }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [student, setStudent] = useState(null);
  const [subRecords, setSubRecords] = useState({
    purchases: [],
    attendance: [],
    transactions: [],
    redemptions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [studentDoc, subs] = await Promise.all([
          fetchStudentById(studentId),
          fetchStudentSubRecords(studentId),
        ]);
        if (!active) return;
        setStudent(studentDoc);
        setSubRecords(subs);
      } catch (err) {
        if (active) setError(err?.message || "Failed to load student profile.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [studentId]);

  if (loading) {
    return (
      <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
    );
  }

  if (error || !student) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          {error || "Student not found"}
        </p>
        <Link href="/students">
          <Button variant="secondary">Return to Students</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile"
        subtitle={`Detailed profile, enrollment, attendance, and rewards ledger for ${student.name}.`}
        actions={
          <Link href="/students">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Students
            </Button>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={student.name} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold text-slate-900">
                {student.name}
              </h2>
              <StatusBadge status={student.status || "Active"} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {student.id} • {student.program || "3-Year Program"} • Registered{" "}
              {formatDate(student.registrationDate)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Wallet Points</p>
            <p className="text-xl font-semibold text-violet-700">
              {student.totalPoints || 0} pts
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Attendance</p>
            <p className="text-xl font-semibold text-slate-900">
              {student.attendancePercentage || 0}%
            </p>
          </div>
        </div>
      </div>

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

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Personal & Contact Information
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{student.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{student.phone}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{student.address || "Not provided"}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Referral & Wallet Details
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 inline-flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-slate-400" />
                  Personal Referral Code
                </span>
                <span className="font-mono font-semibold text-violet-700">
                  {student.referralCode}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Referred By</span>
                <span className="font-medium text-slate-900">
                  {student.referredBy || "Direct Admission"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 inline-flex items-center gap-2">
                  <Coins className="w-4 h-4 text-slate-400" />
                  Available Wallet Balance
                </span>
                <span className="font-semibold text-slate-900">
                  {student.totalPoints || 0} pts
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "courses" && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Enrolled Courses
            </h3>
            {(student.enrolledCourses || []).length === 0 ? (
              <p className="text-xs text-slate-400">No enrolled courses yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {student.enrolledCourses.map((course) => (
                  <span
                    key={course}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-xs font-medium"
                  >
                    {course}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Course Purchase History
            </h3>
            <DataTable
              columns={[
                { key: "id", header: "Order ID" },
                { key: "courseName", header: "Course" },
                {
                  key: "purchaseDate",
                  header: "Date",
                  render: (r) => formatDate(r.purchaseDate),
                },
                {
                  key: "price",
                  header: "Price",
                  render: (r) => formatCurrency(r.price),
                },
                {
                  key: "paymentStatus",
                  header: "Payment",
                  render: (r) => <StatusBadge status={r.paymentStatus} />,
                },
              ]}
              data={subRecords.purchases}
            />
          </div>
        </div>
      )}

      {activeTab === "attendance" && (
        <DataTable
          columns={[
            {
              key: "date",
              header: "Date",
              render: (r) => formatDate(r.date),
            },
            { key: "course", header: "Course" },
            { key: "totalClasses", header: "Total Classes" },
            { key: "presentDays", header: "Present Days" },
            { key: "absentDays", header: "Absent Days" },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={subRecords.attendance}
        />
      )}

      {activeTab === "points" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Points Transaction History
            </h3>
            <DataTable
              columns={[
                { key: "activity", header: "Activity" },
                { key: "description", header: "Description" },
                {
                  key: "createdAtIso",
                  header: "Date",
                  render: (r) => formatDate(r.createdAtIso),
                },
                {
                  key: "pointsEarned",
                  header: "Earned",
                  render: (r) =>
                    r.pointsEarned > 0 ? (
                      <span className="text-emerald-600 font-semibold">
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
                      <span className="text-rose-600 font-semibold">
                        -{r.pointsDeducted}
                      </span>
                    ) : (
                      "-"
                    ),
                },
              ]}
              data={subRecords.transactions}
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Rewards Redemption History
            </h3>
            <DataTable
              columns={[
                { key: "prizeName", header: "Prize" },
                {
                  key: "requiredPoints",
                  header: "Points Used",
                  render: (r) => `${r.requiredPoints} pts`,
                },
                {
                  key: "redemptionDate",
                  header: "Date",
                  render: (r) => formatDate(r.redemptionDate),
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
              ]}
              data={subRecords.redemptions}
            />
          </div>
        </div>
      )}
    </div>
  );
}
