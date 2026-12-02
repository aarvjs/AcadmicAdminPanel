"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Check, X, Pencil, FileBarChart2, SlidersHorizontal } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  ATTENDANCE_RECORDS,
  COURSES,
  INITIAL_ADMIN_SETTINGS,
} from "@/lib/mockData";

export default function AttendanceView() {
  const [records, setRecords] = useState(ATTENDANCE_RECORDS);
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [selectedDate, setSelectedDate] = useState("2025-11-28");
  const [search, setSearch] = useState("");

  const [pointsConfig, setPointsConfig] = useState({
    perPresentClassPoints: String(INITIAL_ADMIN_SETTINGS.perPresentClassPoints),
    weeklyAttendanceBonus: String(INITIAL_ADMIN_SETTINGS.weeklyAttendanceBonus),
    monthlyAttendanceBonus: String(
      INITIAL_ADMIN_SETTINGS.monthlyAttendanceBonus
    ),
  });

  const [editingRecord, setEditingRecord] = useState(null);
  const [editForm, setEditForm] = useState({
    status: "Present",
    presentDays: "",
    absentDays: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchesCourse =
        selectedCourse === "All" || r.course === selectedCourse;
      const matchesQuery =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q);
      return matchesCourse && matchesQuery;
    });
  }, [records, selectedCourse, search]);

  const markAttendance = (id, nextStatus) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id || r.status === nextStatus) return r;
        const deltaPresent = nextStatus === "Present" ? 1 : -1;
        return {
          ...r,
          status: nextStatus,
          date: selectedDate,
          presentDays: Math.max(0, r.presentDays + deltaPresent),
          absentDays: Math.max(0, r.absentDays - deltaPresent),
        };
      })
    );
  };

  const openEditModal = (record) => {
    setEditingRecord(record);
    setEditForm({
      status: record.status,
      presentDays: String(record.presentDays),
      absentDays: String(record.absentDays),
    });
  };

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editingRecord) return;
    const pDays = Math.max(0, Number(editForm.presentDays) || 0);
    const aDays = Math.max(0, Number(editForm.absentDays) || 0);
    setRecords((prev) =>
      prev.map((r) =>
        r.id === editingRecord.id
          ? {
              ...r,
              status: editForm.status,
              presentDays: pDays,
              absentDays: aDays,
              totalClasses: pDays + aDays,
            }
          : r
      )
    );
    setEditingRecord(null);
  };

  const presentCount = filtered.filter((r) => r.status === "Present").length;
  const absentCount = filtered.filter((r) => r.status === "Absent").length;
  const avgPercentage = filtered.length
    ? Math.round(
        filtered.reduce(
          (sum, r) =>
            sum + (r.totalClasses ? (r.presentDays / r.totalClasses) * 100 : 0),
          0
        ) / filtered.length
      )
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="Mark daily class attendance, update records, and configure attendance reward points."
        actions={
          <Link href="/attendance/reports">
            <Button variant="secondary">
              <FileBarChart2 className="w-4 h-4" />
              Attendance Reports
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Present Today"
          value={presentCount}
          subtext={`Selected date: ${selectedDate}`}
          icon={CalendarCheck}
          accent="emerald"
        />
        <StatCard
          label="Absent Today"
          value={absentCount}
          icon={X}
          accent="amber"
        />
        <StatCard
          label="Average Attendance"
          value={`${avgPercentage}%`}
          icon={SlidersHorizontal}
          accent="violet"
        />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          placeholder="Search student name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700"
          aria-label="Select course"
        >
          <option value="All">All Courses</option>
          {COURSES.map((c) => (
            <option key={c.id} value={c.title}>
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

      {/* Attendance Table */}
      <DataTable
        columns={[
          {
            key: "studentName",
            header: "Student",
            render: (r) => (
              <div className="flex items-center gap-3 min-w-[180px]">
                <Avatar name={r.studentName} size="sm" />
                <div>
                  <p className="font-medium text-slate-900">{r.studentName}</p>
                  <p className="text-xs text-slate-500">{r.studentId}</p>
                </div>
              </div>
            ),
          },
          { key: "course", header: "Course" },
          { key: "totalClasses", header: "Total Classes" },
          { key: "presentDays", header: "Present Days" },
          { key: "absentDays", header: "Absent Days" },
          {
            key: "percentage",
            header: "Attendance %",
            render: (r) => {
              const pct = r.totalClasses
                ? Math.round((r.presentDays / r.totalClasses) * 100)
                : 0;
              return <span className="font-semibold text-slate-900">{pct}%</span>;
            },
          },
          {
            key: "status",
            header: "Status",
            render: (r) => <StatusBadge status={r.status} />,
          },
          {
            key: "actions",
            header: "Mark / Edit",
            align: "right",
            render: (r) => (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => markAttendance(r.id, "Present")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    r.status === "Present"
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  Present
                </button>
                <button
                  type="button"
                  onClick={() => markAttendance(r.id, "Absent")}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    r.status === "Absent"
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700"
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  Absent
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(r)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                  title="Edit attendance record"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            ),
          },
        ]}
        data={filtered}
      />

      {/* Attendance Points Configuration */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Attendance Points Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            All attendance reward values are configurable for future automated rules and are not automatically awarded in this frontend preview.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Per Present Class (Points)"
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
            label="Weekly Attendance Bonus (Points)"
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
            label="Monthly Attendance Bonus (Points)"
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
        </div>
      </div>

      {/* Edit Attendance Record Modal */}
      <Modal
        open={Boolean(editingRecord)}
        onClose={() => setEditingRecord(null)}
        title="Edit Attendance Record"
        description={editingRecord?.studentName}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditingRecord(null)}
            >
              Cancel
            </Button>
            <Button type="submit" form="edit-attendance-form">
              Save Record
            </Button>
          </>
        }
      >
        <form
          id="edit-attendance-form"
          onSubmit={saveEdit}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={editForm.status}
              onChange={(e) =>
                setEditForm({ ...editForm, status: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Present Days"
              type="number"
              min="0"
              value={editForm.presentDays}
              onChange={(e) =>
                setEditForm({ ...editForm, presentDays: e.target.value })
              }
            />
            <Input
              label="Absent Days"
              type="number"
              min="0"
              value={editForm.absentDays}
              onChange={(e) =>
                setEditForm({ ...editForm, absentDays: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
