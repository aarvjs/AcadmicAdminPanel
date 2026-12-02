"use client";

import Link from "next/link";
import {
  Users,
  UserCheck,
  BookOpen,
  ShoppingBag,
  Coins,
  Share2,
  CalendarCheck,
  Gift,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import { useIsClient } from "@/hooks/useIsClient";
import {
  DASHBOARD_METRICS,
  STUDENT_GROWTH_DATA,
  COURSE_ENROLLMENT_DATA,
  ATTENDANCE_TREND_DATA,
  STUDENTS,
  PURCHASES,
  RECENT_ACTIVITIES,
} from "@/lib/mockData";
import { formatCurrency, formatDate, formatNumber } from "@/utils/formatters";

export default function DashboardOverview() {
  const mounted = useIsClient();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academy Overview"
        subtitle="Monitor student growth, course purchases, reward distribution, and attendance."
        actions={
          <>
            <Link href="/students/add">
              <Button variant="secondary" size="md">
                <Plus className="w-4 h-4" />
                Add Student
              </Button>
            </Link>
            <Link href="/courses/add">
              <Button size="md">
                <Plus className="w-4 h-4" />
                Add Course
              </Button>
            </Link>
          </>
        }
      />

      {/* 8 Required KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Students"
          value={formatNumber(DASHBOARD_METRICS.totalStudents)}
          subtext="+38 registered this month"
          icon={Users}
          accent="violet"
        />
        <StatCard
          label="Active Students"
          value={formatNumber(DASHBOARD_METRICS.activeStudents)}
          subtext="90.9% account activity"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          label="Total Courses"
          value={formatNumber(DASHBOARD_METRICS.totalCourses)}
          subtext="Global certification tracks"
          icon={BookOpen}
          accent="blue"
        />
        <StatCard
          label="Course Purchases"
          value={formatNumber(DASHBOARD_METRICS.totalPurchases)}
          subtext="Across active cohorts"
          icon={ShoppingBag}
          accent="violet"
        />
        <StatCard
          label="Points Distributed"
          value={formatNumber(DASHBOARD_METRICS.totalPointsDistributed)}
          subtext="Referrals, tests & attendance"
          icon={Coins}
          accent="amber"
        />
        <StatCard
          label="Total Referrals"
          value={formatNumber(DASHBOARD_METRICS.totalReferrals)}
          subtext="20 pts per verified admission"
          icon={Share2}
          accent="violet"
        />
        <StatCard
          label="Attendance Overview"
          value={`${DASHBOARD_METRICS.attendanceOverview}%`}
          subtext="Average batch attendance"
          icon={CalendarCheck}
          accent="emerald"
        />
        <StatCard
          label="Rewards Redeemed"
          value={formatNumber(DASHBOARD_METRICS.totalRewardsRedeemed)}
          subtext="Certification vouchers claimed"
          icon={Gift}
          accent="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Student Growth
            </h2>
            <p className="text-xs text-slate-500">
              Total vs active student accounts (last 6 months)
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={STUDENT_GROWTH_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="students"
                    stroke="#6d28d9"
                    fill="#ede9fe"
                    strokeWidth={2}
                    name="Total Students"
                  />
                  <Area
                    type="monotone"
                    dataKey="active"
                    stroke="#10b981"
                    fill="#d1fae5"
                    strokeWidth={2}
                    name="Active Students"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-slate-50 rounded-lg animate-pulse" />
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Course Enrollment
            </h2>
            <p className="text-xs text-slate-500">
              Enrolled students by certification track
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={COURSE_ENROLLMENT_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="course" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar
                    dataKey="enrolled"
                    fill="#7c3aed"
                    radius={[6, 6, 0, 0]}
                    name="Enrolled"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-slate-50 rounded-lg animate-pulse" />
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Attendance Trend
            </h2>
            <p className="text-xs text-slate-500">
              Weekly average attendance percentage
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ATTENDANCE_TREND_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis domain={[75, 100]} tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#6d28d9"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#6d28d9" }}
                    name="Attendance %"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-slate-50 rounded-lg animate-pulse" />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Summaries: Recent Registrations, Recent Purchases, Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Registrations
            </h2>
            <Link
              href="/students"
              className="text-xs font-medium text-violet-600 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3.5">
            {STUDENTS.slice(0, 4).map((student) => (
              <Link
                key={student.id}
                href={`/students/${student.id}`}
                className="flex items-center justify-between gap-3 p-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={student.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {student.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {student.program} • {formatDate(student.registrationDate)}
                    </p>
                  </div>
                </div>
                <StatusBadge status={student.status} />
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Course Purchases
            </h2>
            <Link
              href="/purchases"
              className="text-xs font-medium text-violet-600 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="space-y-3.5">
            {PURCHASES.slice(0, 4).map((purchase) => (
              <Link
                key={purchase.id}
                href={`/purchases/${purchase.id}`}
                className="flex items-center justify-between gap-3 p-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {purchase.courseName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {purchase.studentName} • {formatCurrency(purchase.price)}
                  </p>
                </div>
                <StatusBadge status={purchase.paymentStatus} />
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Activities
            </h2>
            <Link
              href="/points"
              className="text-xs font-medium text-violet-600 hover:underline"
            >
              Points log
            </Link>
          </div>
          <div className="space-y-4">
            {RECENT_ACTIVITIES.map((act) => (
              <div key={act.id} className="flex gap-3">
                <span className="w-2 h-2 rounded-full bg-violet-600 mt-1.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800">
                    {act.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{act.detail}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{act.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
