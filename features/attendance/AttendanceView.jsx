"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Check,
  X,
  FileBarChart2,
  SlidersHorizontal,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import {
  fetchCollection,
  fetchSettingsBundle,
  markAttendanceViaFunction,
  saveAttendanceRules,
} from "@/lib/services/adminFirestoreService";

export default function AttendanceView() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingRules, setSavingRules] = useState(false);

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [search, setSearch] = useState("");

  const [pointsConfig, setPointsConfig] = useState({
    perPresentClassPoints: "2",
    weeklyAttendanceBonus: "5",
    monthlyAttendanceBonus: "10",
    minAttendancePercentage: "90",
    enabled: true,
  });

  async function refreshAttendance() {
    try {
      const [studentRows, courseRows, attendanceRows, bundle] =
        await Promise.all([
          fetchCollection("students"),
          fetchCollection("courses"),
          fetchCollection("attendance", "date"),
          fetchSettingsBundle(),
        ]);
      setStudents(studentRows);
      setCourses(courseRows);
      setRecords(attendanceRows);
      if (courseRows.length > 0 && !selectedCourseId) {
        setSelectedCourseId(courseRows[0].id);
      }
      if (bundle?.attendanceRules) {
        setPointsConfig({
          perPresentClassPoints: String(
            bundle.attendanceRules.perPresentClassPoints ?? 2
          ),
          weeklyAttendanceBonus: String(
            bundle.attendanceRules.weeklyAttendanceBonus ?? 5
          ),
          monthlyAttendanceBonus: String(
            bundle.attendanceRules.monthlyAttendanceBonus ?? 10
          ),
          minAttendancePercentage: String(
            bundle.attendanceRules.minAttendancePercentage ?? 90
          ),
          enabled: bundle.attendanceRules.enabled !== false,
        });
      }
    } catch (err) {
      setError(err?.message || "Failed to load attendance data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCollection("students"),
      fetchCollection("courses"),
      fetchCollection("attendance", "date"),
      fetchSettingsBundle(),
    ])
      .then(([studentRows, courseRows, attendanceRows, bundle]) => {
        if (!active) return;
        setStudents(studentRows);
        setCourses(courseRows);
        setRecords(attendanceRows);
        if (courseRows.length > 0) {
          setSelectedCourseId(courseRows[0].id);
        }
        if (bundle?.attendanceRules) {
          setPointsConfig({
            perPresentClassPoints: String(
              bundle.attendanceRules.perPresentClassPoints ?? 2
            ),
            weeklyAttendanceBonus: String(
              bundle.attendanceRules.weeklyAttendanceBonus ?? 5
            ),
            monthlyAttendanceBonus: String(
              bundle.attendanceRules.monthlyAttendanceBonus ?? 10
            ),
            minAttendancePercentage: String(
              bundle.attendanceRules.minAttendancePercentage ?? 90
            ),
            enabled: bundle.attendanceRules.enabled !== false,
          });
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load attendance data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        const matchesSearch =
          !q ||
          (s.name || "").toLowerCase().includes(q) ||
          (s.id || "").toLowerCase().includes(q);
        const matchesCourse =
          !selectedCourse ||
          (Array.isArray(s.enrolledCourses) &&
            s.enrolledCourses.includes(selectedCourse.title));
        return matchesSearch && matchesCourse;
      })
      .map((s) => {
        const rec = records.find(
          (r) =>
            r.studentId === s.id &&
            r.date === selectedDate &&
            (!selectedCourse || r.courseId === selectedCourse.id)
        );
        return {
          ...s,
          todayStatus: rec?.status || "Unmarked",
          courseLabel: selectedCourse?.title || (s.enrolledCourses?.[0] ?? "-"),
        };
      });
  }, [students, records, selectedCourse, selectedDate, search]);

  const markStudent = async (student, status) => {
    if (!selectedCourse) {
      setError("Select a course before marking attendance.");
      return;
    }
    setError("");
    try {
      await markAttendanceViaFunction({
        studentId: student.id,
        courseId: selectedCourse.id,
        courseName: selectedCourse.title,
        date: selectedDate,
        status,
      });
      await refreshAttendance();
    } catch (err) {
      setError(err?.message || "Failed to mark attendance.");
    }
  };

  const handleSaveRules = async () => {
    setSavingRules(true);
    try {
      await saveAttendanceRules({
        perPresentClassPoints: Number(pointsConfig.perPresentClassPoints) || 0,
        weeklyAttendanceBonus: Number(pointsConfig.weeklyAttendanceBonus) || 0,
        monthlyAttendanceBonus:
          Number(pointsConfig.monthlyAttendanceBonus) || 0,
        minAttendancePercentage:
          Number(pointsConfig.minAttendancePercentage) || 90,
        enabled: pointsConfig.enabled,
      });
    } finally {
      setSavingRules(false);
    }
  };

  const presentCount = rows.filter((r) => r.todayStatus === "Present").length;
  const absentCount = rows.filter((r) => r.todayStatus === "Absent").length;
  const avgPercentage = rows.length
    ? Math.round(
        rows.reduce((sum, r) => sum + Number(r.attendancePercentage || 0), 0) /
          rows.length
      )
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="Select a course and date to mark attendance and manage attendance reward rules."
        actions={
          <Link href="/attendance/reports">
            <Button variant="secondary">
              <FileBarChart2 className="w-4 h-4" />
              Attendance Reports
            </Button>
          </Link>
        }
      />

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Present on Date"
          value={presentCount}
          subtext={selectedDate}
          icon={CalendarCheck}
          accent="emerald"
        />
        <StatCard label="Absent on Date" value={absentCount} icon={X} accent="amber" />
        <StatCard
          label="Average Attendance"
          value={`${avgPercentage}%`}
          icon={SlidersHorizontal}
          accent="violet"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          placeholder="Search student name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700"
          aria-label="Select course"
        >
          <option value="">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700"
          aria-label="Select attendance date"
        />
      </div>

      <DataTable
        loading={loading}
        columns={[
          {
            key: "name",
            header: "Student",
            render: (r) => (
              <div className="flex items-center gap-3 min-w-[180px]">
                <Avatar name={r.name} size="sm" />
                <div>
                  <p className="font-medium text-slate-900">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.id}</p>
                </div>
              </div>
            ),
          },
          { key: "courseLabel", header: "Course" },
          {
            key: "totalClasses",
            header: "Total Classes",
            render: (r) => r.totalClasses || 0,
          },
          {
            key: "presentDays",
            header: "Present",
            render: (r) => r.presentDays || 0,
          },
          {
            key: "absentDays",
            header: "Absent",
            render: (r) => r.absentDays || 0,
          },
          {
            key: "attendancePercentage",
            header: "Attendance %",
            render: (r) => (
              <span className="font-semibold text-slate-900">
                {r.attendancePercentage || 0}%
              </span>
            ),
          },
          {
            key: "todayStatus",
            header: "Status",
            render: (r) => <StatusBadge status={r.todayStatus} />,
          },
          {
            key: "actions",
            header: "Mark Attendance",
            align: "right",
            render: (r) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => markStudent(r, "Present")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    r.todayStatus === "Present"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Present
                </button>
                <button
                  type="button"
                  onClick={() => markStudent(r, "Absent")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    r.todayStatus === "Absent"
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  Absent
                </button>
              </div>
            ),
          },
        ]}
        data={rows}
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Attendance Points Configuration
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored in Firestore (`attendanceRules/default`) and evaluated server-side when attendance is marked.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={pointsConfig.enabled}
              onChange={(e) =>
                setPointsConfig({ ...pointsConfig, enabled: e.target.checked })
              }
              className="rounded border-slate-300 text-violet-600"
            />
            <span>Rewards Enabled</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Input
            label="Per Present Class (Pts)"
            type="number"
            min="0"
            value={pointsConfig.perPresentClassPoints}
            onChange={(e) =>
              setPointsConfig({
                ...pointsConfig,
                perPresentClassPoints: e.target.value,
              })
            }
          />
          <Input
            label="Weekly Bonus (Pts)"
            type="number"
            min="0"
            value={pointsConfig.weeklyAttendanceBonus}
            onChange={(e) =>
              setPointsConfig({
                ...pointsConfig,
                weeklyAttendanceBonus: e.target.value,
              })
            }
          />
          <Input
            label="Monthly Bonus (Pts)"
            type="number"
            min="0"
            value={pointsConfig.monthlyAttendanceBonus}
            onChange={(e) =>
              setPointsConfig({
                ...pointsConfig,
                monthlyAttendanceBonus: e.target.value,
              })
            }
          />
          <Input
            label="Minimum Attendance %"
            type="number"
            min="0"
            max="100"
            value={pointsConfig.minAttendancePercentage}
            onChange={(e) =>
              setPointsConfig({
                ...pointsConfig,
                minAttendancePercentage: e.target.value,
              })
            }
          />
        </div>
        <div className="flex justify-end">
          <Button onClick={handleSaveRules} disabled={savingRules}>
            {savingRules ? "Saving Rules..." : "Save Attendance Rules"}
          </Button>
        </div>
      </div>
    </div>
  );
}
