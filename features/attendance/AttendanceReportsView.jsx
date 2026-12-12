"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import { useIsClient } from "@/hooks/useIsClient";
import { fetchCollection } from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

const SEMESTERS = [
  "Semester 1",
  "Semester 2",
  "Semester 3",
  "Semester 4",
  "Semester 5",
  "Semester 6",
];

export default function AttendanceReportsView() {
  const mounted = useIsClient();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [programFilter, setProgramFilter] = useState("All");
  const [semesterFilter, setSemesterFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const attRows = await fetchCollection("attendance");
        if (!active) return;
        setRecords(attRows);
      } catch (err) {
        if (active) setError(err?.message || "Failed to load attendance logs.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const programOptions = useMemo(() => {
    const set = new Set(["2-Year Program", "3-Year Program"]);
    records.forEach((r) => {
      if (r.program) set.add(r.program);
    });
    return Array.from(set);
  }, [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchesProg =
        programFilter === "All" || r.program === programFilter;
      const matchesSem =
        semesterFilter === "All" || r.semester === semesterFilter;
      const matchesStatus =
        statusFilter === "All" || r.status === statusFilter;
      return matchesProg && matchesSem && matchesStatus;
    });
  }, [records, programFilter, semesterFilter, statusFilter]);

  const chartData = useMemo(() => {
    return filtered.slice(0, 12).map((r) => ({
      name: (r.studentName || "Student").split(" ")[0],
      percentage:
        r.percentage !== undefined
          ? Number(r.percentage)
          : r.totalClasses
            ? Math.round((r.presentDays / r.totalClasses) * 100)
            : 0,
    }));
  }, [filtered]);

  const resetFilters = () => {
    setProgramFilter("All");
    setSemesterFilter("All");
    setStatusFilter("All");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Reports"
        subtitle="Review semester-wise student attendance percentages and reward points credited."
        actions={
          <Link href="/attendance">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Attendance
            </Button>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter report by program"
          >
            <option value="All">All Programs</option>
            {programOptions.map((prog) => (
              <option key={prog} value={prog}>
                {prog}
              </option>
            ))}
          </select>
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter report by semester"
          >
            <option value="All">All Semesters</option>
            {SEMESTERS.map((sem) => (
              <option key={sem} value={sem}>
                {sem}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter report by status"
          >
            <option value="All">All Statuses</option>
            <option value="Qualified">Qualified</option>
            <option value="Recorded">Recorded</option>
          </select>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Report entries: <strong>{filtered.length}</strong>
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-violet-600 hover:underline font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset filters
          </button>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">
            Student Attendance Percentage Breakdown
          </h2>
          <div className="h-60 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar
                    dataKey="percentage"
                    fill="#7c3aed"
                    radius={[6, 6, 0, 0]}
                    name="Attendance %"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full bg-slate-50 rounded-lg animate-pulse" />
            )}
          </div>
        </div>
      )}

      <DataTable
        loading={loading}
        error={error}
        columns={[
          { key: "studentName", header: "Student" },
          {
            key: "program",
            header: "Program",
            render: (r) => r.program || "-",
          },
          {
            key: "semester",
            header: "Semester",
            render: (r) => r.semester || r.course || "-",
          },
          {
            key: "percentage",
            header: "Attendance %",
            render: (r) => {
              const pct =
                r.percentage !== undefined
                  ? r.percentage
                  : r.totalClasses
                    ? Math.round((r.presentDays / r.totalClasses) * 100)
                    : 0;
              return <span className="font-semibold text-slate-900">{pct}%</span>;
            },
          },
          {
            key: "pointsAwarded",
            header: "Points Credited",
            render: (r) =>
              r.pointsAwarded ? (
                <span className="font-semibold text-emerald-700">
                  +{r.pointsAwarded} pts
                </span>
              ) : (
                "0 pts"
              ),
          },
          {
            key: "date",
            header: "Updated",
            render: (r) => formatDate(r.date),
          },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusBadge status={r.status || "Recorded"} />,
          },
        ]}
        data={filtered}
      />
    </div>
  );
}
