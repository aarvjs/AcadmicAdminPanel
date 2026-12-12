"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  Award,
  GraduationCap,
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
import {
  DEFAULT_ACADEMY_PROGRAMS,
  STATIC_GLOBAL_CERTIFICATIONS,
  fetchCollection,
  fetchProgramsConfig,
} from "@/lib/services/adminFirestoreService";
import { formatDate, formatNumber } from "@/utils/formatters";

export default function DashboardOverview() {
  const mounted = useIsClient();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    students: [],
    certifications: STATIC_GLOBAL_CERTIFICATIONS,
    programs: DEFAULT_ACADEMY_PROGRAMS,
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
          certRows,
          programs,
          transactions,
          referrals,
          attendance,
          tasks,
          submissions,
          redemptions,
        ] = await Promise.all([
          fetchCollection("students"),
          fetchCollection("rewards"),
          fetchProgramsConfig(),
          fetchCollection("pointTransactions"),
          fetchCollection("referrals"),
          fetchCollection("attendance"),
          fetchCollection("tasks"),
          fetchCollection("taskSubmissions"),
          fetchCollection("redemptions"),
        ]);
        if (!active) return;
        setData({
          students,
          certifications:
            certRows.length > 0 ? certRows : STATIC_GLOBAL_CERTIFICATIONS,
          programs,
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
      totalCertifications: data.certifications.length,
      totalPrograms: data.programs.length,
      totalPointsDistributed,
      totalReferrals: data.referrals.length,
      attendanceOverview: avgAttendance,
      totalClaims: data.redemptions.length,
      totalTasks: data.tasks.length,
      pendingSubmissions,
    };
  }, [data]);

  const certChartData = useMemo(() => {
    return [...data.certifications]
      .sort((a, b) => Number(a.requiredPoints || 0) - Number(b.requiredPoints || 0))
      .slice(0, 6)
      .map((c) => ({
        cert: (c.examCode || c.name || "").slice(0, 10),
        points: Number(c.requiredPoints || 0),
      }));
  }, [data.certifications]);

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
    const bySem = new Map();
    data.attendance.forEach((r) => {
      const label = r.semester || r.date || "Recent";
      const entry = bySem.get(label) || { label, sum: 0, count: 0 };
      const pct =
        r.percentage !== undefined
          ? Number(r.percentage)
          : r.status === "Present"
            ? 100
            : 0;
      entry.sum += pct;
      entry.count += 1;
      bySem.set(label, entry);
    });
    return Array.from(bySem.values())
      .map((e) => ({
        week: e.label,
        rate: e.count ? Math.round(e.sum / e.count) : 0,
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
        subtitle="Live Firestore overview of students, programs, certifications, points, tasks, and attendance."
        actions={
          <>
            <Link href="/students/add">
              <Button variant="secondary" size="md">
                <Plus className="w-4 h-4" />
                Add Student
              </Button>
            </Link>
            <Link href="/certifications">
              <Button size="md">
                <Award className="w-4 h-4" />
                Certifications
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
              label="Global Certifications"
              value={formatNumber(stats.totalCertifications)}
              icon={Award}
              accent="blue"
            />
            <StatCard
              label="Academy Programs"
              value={formatNumber(stats.totalPrograms)}
              icon={GraduationCap}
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
              label="Certificate Claims"
              value={formatNumber(stats.totalClaims)}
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
                <strong>{stats.pendingSubmissions}</strong> submissions awaiting
                review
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
            <p className="text-xs text-slate-500">Registrations by month</p>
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
              Global Certification Tiers
            </h2>
            <p className="text-xs text-slate-500">
              Required reward points per track
            </p>
          </div>
          <div className="h-60 w-full">
            {mounted && certChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={certChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="cert" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar
                    dataKey="points"
                    fill="#7c3aed"
                    radius={[6, 6, 0, 0]}
                    name="Required Points"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No certification data yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Attendance Overview
            </h2>
            <p className="text-xs text-slate-500">
              Average attendance % by semester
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
              Recent Certificate Claims
            </h2>
            <Link
              href="/certifications"
              className="text-xs font-medium text-violet-600 hover:underline"
            >
              View all
            </Link>
          </div>
          {data.redemptions.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No certificate claims submitted yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {data.redemptions.slice(0, 4).map((claim) => (
                <div
                  key={claim.id}
                  className="flex items-center justify-between gap-3 p-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {claim.prizeName || claim.certificationName || "Certificate"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {claim.studentName} • {claim.requiredPoints || 0} pts
                    </p>
                  </div>
                  <StatusBadge status={claim.status || "Pending"} />
                </div>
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
            <p className="text-xs text-slate-400 py-4">
              No transactions recorded yet.
            </p>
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
