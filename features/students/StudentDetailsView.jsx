"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Phone, MapPin, Share2, Coins } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Avatar from "@/components/common/Avatar";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import DataTable from "@/components/common/DataTable";
import {
  STUDENTS,
  PURCHASES,
  ATTENDANCE_RECORDS,
  POINTS_TRANSACTIONS,
  REDEMPTIONS,
} from "@/lib/mockData";
import { formatCurrency, formatDate } from "@/utils/formatters";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "courses", label: "Courses & Purchases" },
  { id: "attendance", label: "Attendance History" },
  { id: "points", label: "Points & Rewards" },
];

export default function StudentDetailsView({ studentId }) {
  const [activeTab, setActiveTab] = useState("overview");
  const student = STUDENTS.find((s) => s.id === studentId);

  if (!student) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Student not found
        </p>
        <p className="text-sm text-slate-500">
          No student record matches ID &ldquo;{studentId}&rdquo;.
        </p>
        <Link href="/students">
          <Button variant="secondary">Return to Students</Button>
        </Link>
      </div>
    );
  }

  const studentPurchases = PURCHASES.filter((p) => p.studentId === student.id);
  const studentAttendance = ATTENDANCE_RECORDS.filter(
    (a) => a.studentId === student.id
  );
  const studentPoints = POINTS_TRANSACTIONS.filter(
    (t) => t.studentId === student.id
  );
  const studentRedemptions = REDEMPTIONS.filter(
    (r) => r.studentId === student.id
  );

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

      {/* Top Profile Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={student.name} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold text-slate-900">
                {student.name}
              </h2>
              <StatusBadge status={student.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {student.id} • {student.program} • Registered{" "}
              {formatDate(student.registrationDate)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Total Earned Points</p>
            <p className="text-xl font-semibold text-violet-700">
              {student.totalPoints} pts
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Attendance</p>
            <p className="text-xl font-semibold text-slate-900">
              {student.attendancePercentage}%
            </p>
          </div>
        </div>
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
                <span>{student.address}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Referral & Program Details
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
                  {student.referredBy}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 inline-flex items-center gap-2">
                  <Coins className="w-4 h-4 text-slate-400" />
                  Current Points Balance
                </span>
                <span className="font-semibold text-slate-900">
                  {student.totalPoints} pts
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
              data={studentPurchases}
              emptyTitle="No course purchases found"
              emptyDescription="This student has no recorded purchase transactions."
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
              header: "Latest Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
          data={studentAttendance}
          emptyTitle="No attendance history"
          emptyDescription="Attendance records for this student will appear here."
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
                  key: "date",
                  header: "Date",
                  render: (r) => formatDate(r.date),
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
              data={studentPoints}
              emptyTitle="No points transactions"
              emptyDescription="Points earned or redeemed by this student will appear here."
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
              data={studentRedemptions}
              emptyTitle="No reward redemptions"
              emptyDescription="This student has not redeemed any prizes yet."
            />
          </div>
        </div>
      )}
    </div>
  );
}
