"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  BookOpen,
  ShoppingBag,
  Coins,
  Share2,
  CalendarCheck,
  Gift,
  ClipboardCheck,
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
import { fetchCollection } from "@/lib/services/adminFirestoreService";
import { formatCurrency, formatDate, formatNumber } from "@/utils/formatters";

export default function DashboardOverview() {
  const mounted = useIsClient();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    students: [],
    courses: [],
    purchases: [],
    transactions: [],
    referrals: [],
    attendance: [],
    tasks: [],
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
          courses,
          purchases,
          transactions,
          referrals,
          attendance,
          tasks,
          submissions,
          redemptions,
        ] = await Promise.all([
          fetchCollection("students"),
          fetchCollection("courses"),
          fetchCollection("coursePurchases"),
          fetchCollection("pointTransactions"),
          fetchCollection("referrals"),
          fetchCollection("attendance", "date"),
          fetchCollection("tasks"),
          fetchCollection("taskSubmissions"),
          fetchCollection("redemptions"),
        ]);
        if (!active) return;
        setData({
          students,
          courses,
          purchases,
          transactions,
          referrals,
          attendance,
          tasks,
          submissions,
          redemptions,
        });
      } catch (err) {
        if (active) setError(err?.message || "Unable to load dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const activeStudents = data.students.filter(
      (s) => s.status === "Active"
    ).length;
    const totalPointsDistributed = data.transactions.reduce(
      (sum, t) => sum + Number(t.pointsEarned || 0),
      0
    );
    const avgAttendance = data.students.length
      ? Math.round(
          data.students.reduce(
            (sum, s) => sum + Number(s.attendancePercentage || 0),
            0
          ) / data.students.length
        )
      : 0;
    const pendingSubmissions = data.submissions.filter(
      (s) => s.status === "Pending"
    ).length;

    return {
      totalStudents: data.students.length,
      activeStudents,
      totalCourses: data.courses.length,
      totalPurchases: data.purchases.length,
      totalPointsDistributed,
      totalReferrals: data.referrals.length,
      attendanceOverview: avgAttendance,
      totalRewardsRedeemed: data.redemptions.length,
      totalTasks: data.tasks.length,
      pendingSubmissions,
    };
  }, [data]);

  const courseChartData = useMemo(() => {
    return data.courses.slice(0, 6).map((c) => ({
      course: c.title.slice(0, 12),
      enrolled: Number(c.enrolledCount || 0),
    }));
  }, [data.courses]);

  const studentGrowthData = useMemo(() => {
    const grouped = new Map();
    data.students.forEach((s) => {
      const month = (s.registrationDate || "").slice(0, 7) || "Current";
      const prev = grouped.get(month) || { month, students: 0, active: 0 };
      prev.students += 1;
      if (s.status === "Active") prev.active += 1;
      grouped.set(month, prev);
    });
    return Array.from(grouped.values()).sort((a, b) =>
      a.month.localeCompare(b.month)
    );
  }, [data.students]);

  const attendanceChartData = useMemo(() => {
    const byDate = new Map();
    data.attendance.forEach((r) => {
      const d = r.date || "Recent";
      const entry = byDate.get(d) || { date: d, present: 0, total: 0 };
      entry.total += 1;
      if (r.status === "Present") entry.present += 1;
      byDate.set(d, entry);
    });
    return Array.from(byDate.values())
      .map((e) => ({
        week: e.date,
        rate: e.total ? Math.round((e.present / e.total) * 100) : 0,
      }))
      .slice(-6);
  }, [data.attendance]);

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-8 text-center">
        <p className="text-sm font-semibold text-slate-900">
          Dashboard Load Error
        </p>
        <p className="text-xs text-rose-600 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academy Overview"
        subtitle="Live Firestore overview of students, courses, purchases, points, tasks, and attendance."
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

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Students"
              value={formatNumber(stats.totalStudents)}
              icon={Users}
              accent="violet"
            />
            <StatCard
              label="Active Students"
              value={formatNumber(stats.activeStudents)}
              icon={UserCheck}
              accent="emerald"
            />
            <StatCard
              label="Total Courses"
              value={formatNumber(stats.totalCourses)}
              icon={BookOpen}
              accent="blue"
            />
            <StatCard
              label="Course Purchases"
              value={formatNumber(stats.totalPurchases)}
              icon={ShoppingBag}
              accent="violet"
            />
            <StatCard
              label="Points Distributed"
              value={formatNumber(stats.totalPointsDistributed)}
              icon={Coins}
              accent="amber"
            />
            <StatCard
              label="Total Referrals"
              value={formatNumber(stats.totalReferrals)}
              icon={Share2}
              accent="violet"
            />
            <StatCard
              label="Attendance Overview"
              value={`${stats.attendanceOverview}%`}
              icon={CalendarCheck}
              accent="emerald"
            />
            <StatCard
              label="Rewards Redeemed"
              value={formatNumber(stats.totalRewardsRedeemed)}
              subtext={`${stats.totalTasks} tasks • ${stats.pendingSubmissions} pending`}
              icon={Gift}
              accent="amber"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <ClipboardCheck className="w-4 h-4 text-violet-600" />
              <span>
                <strong>{stats.totalTasks}</strong> published tasks •{" "}
                <strong>{stats.pendingSubmissions}</strong> submissions awaiting review
              </span>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              Manage Tasks →
            </Link>
          </div>
        </>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Student Growth
            </h2>
            <p className="text-xs text-slate-500">
              Registrations by month
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted && studentGrowthData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={studentGrowthData}>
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
                    name="Registered"
                  />
                  <Area
                    type="monotone"
                    dataKey="active"
                    stroke="#10b981"
                    fill="#d1fae5"
                    strokeWidth={2}
                    name="Active"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No student growth data yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Course Enrollment
            </h2>
            <p className="text-xs text-slate-500">
              Enrolled students by course
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted && courseChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseChartData}>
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
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No course enrollment data yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Attendance Trend
            </h2>
            <p className="text-xs text-slate-500">
              Recent attendance rate (%)
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted && attendanceChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={attendanceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} />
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
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No attendance logs yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Summaries */}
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
          {data.students.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No students registered yet.</p>
          ) : (
            <div className="space-y-3.5">
              {data.students.slice(0, 4).map((student) => (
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
                        {student.program || "Student"} •{" "}
                        {formatDate(student.registrationDate)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={student.status || "Active"} />
                </Link>
              ))}
            </div>
          )}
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
          {data.purchases.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No course purchases yet.</p>
          ) : (
            <div className="space-y-3.5">
              {data.purchases.slice(0, 4).map((purchase) => (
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
                  <StatusBadge status={purchase.paymentStatus || "Paid"} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Point Transactions
            </h2>
            <Link
              href="/points"
              className="text-xs font-medium text-violet-600 hover:underline"
            >
              Points log
            </Link>
          </div>
          {data.transactions.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No transactions recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {data.transactions.slice(0, 4).map((tx) => (
                <div key={tx.id} className="flex gap-3">
                  <span className="w-2 h-2 rounded-full bg-violet-600 mt-1.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {tx.activity}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tx.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
