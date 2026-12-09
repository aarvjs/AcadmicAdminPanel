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

export default function AttendanceReportsView() {
  const mounted = useIsClient();
  const [records, setRecords] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [attRows, courseRows] = await Promise.all([
          fetchCollection("attendance", "date"),
          fetchCollection("courses"),
        ]);
        if (!active) return;
        setRecords(attRows);
        setCourses(courseRows);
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

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchesCourse = courseFilter === "All" || r.course === courseFilter;
      const matchesStatus = statusFilter === "All" || r.status === statusFilter;
      const matchesFrom = !dateFrom || (r.date || "") >= dateFrom;
      const matchesTo = !dateTo || (r.date || "") <= dateTo;
      return matchesCourse && matchesStatus && matchesFrom && matchesTo;
    });
  }, [records, courseFilter, statusFilter, dateFrom, dateTo]);

  const chartData = useMemo(() => {
    return filtered.slice(0, 10).map((r) => ({
      name: (r.studentName || "Student").split(" ")[0],
      percentage: r.totalClasses
        ? Math.round((r.presentDays / r.totalClasses) * 100)
        : 0,
    }));
  }, [filtered]);

  const resetFilters = () => {
    setCourseFilter("All");
    setStatusFilter("All");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Reports"
        subtitle="Filter attendance metrics across courses and date ranges."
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="Filter report by course"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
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
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700"
            aria-label="To date"
          />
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
          { key: "course", header: "Course" },
          {
            key: "date",
            header: "Date",
            render: (r) => formatDate(r.date),
          },
          { key: "totalClasses", header: "Total Classes" },
          { key: "presentDays", header: "Present" },
          { key: "absentDays", header: "Absent" },
          {
            key: "pct",
            header: "Attendance %",
            render: (r) =>
              `${r.totalClasses ? Math.round((r.presentDays / r.totalClasses) * 100) : 0}%`,
          },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
        ]}
        data={filtered}
      />
    </div>
  );
}
