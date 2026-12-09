"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Eye, Pencil, Power, RotateCcw } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Avatar from "@/components/common/Avatar";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  fetchCollection,
  updateStudentViaFunction,
} from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

const PAGE_SIZE = 10;

export default function StudentsView() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [editingStudent, setEditingStudent] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    program: "",
    status: "Active",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const [studentRows, courseRows] = await Promise.all([
          fetchCollection("students"),
          fetchCollection("courses"),
        ]);
        if (!active) return;
        setStudents(studentRows);
        setCourses(courseRows);
      } catch (err) {
        if (active) setError(err?.message || "Failed to fetch students.");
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
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesQuery =
        !q ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.email || "").toLowerCase().includes(q) ||
        (s.phone || "").includes(q) ||
        (s.id || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || s.status === statusFilter;
      const matchesCourse =
        courseFilter === "All" ||
        (Array.isArray(s.enrolledCourses) &&
          s.enrolledCourses.includes(courseFilter));
      const reg = s.registrationDate || "";
      const matchesFrom = !dateFrom || reg >= dateFrom;
      const matchesTo = !dateTo || reg <= dateTo;
      return (
        matchesQuery &&
        matchesStatus &&
        matchesCourse &&
        matchesFrom &&
        matchesTo
      );
    });
  }, [students, search, statusFilter, courseFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleStatus = async (student) => {
    const nextStatus = student.status === "Active" ? "Inactive" : "Active";
    setActionError("");
    try {
      await updateStudentViaFunction({
        studentId: student.id,
        status: nextStatus,
      });
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id ? { ...s, status: nextStatus } : s
        )
      );
    } catch (err) {
      setActionError(err?.message || "Failed to update student status.");
    }
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setEditForm({
      name: student.name || "",
      phone: student.phone || "",
      program: student.program || "3-Year Program",
      status: student.status || "Active",
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingStudent || !editForm.name.trim()) return;
    setActionError("");
    try {
      setSaving(true);
      await updateStudentViaFunction({
        studentId: editingStudent.id,
        ...editForm,
      });
      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingStudent.id ? { ...s, ...editForm } : s
        )
      );
      setEditingStudent(null);
    } catch (err) {
      setActionError(err?.message || "Failed to save student changes.");
    } finally {
      setSaving(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setCourseFilter("All");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const columns = [
    {
      key: "student",
      header: "Student",
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <Avatar name={row.name} />
          <div className="min-w-0">
            <Link
              href={`/students/${row.id}`}
              className="font-medium text-slate-900 hover:text-violet-700 block truncate"
            >
              {row.name}
            </Link>
            <p className="text-xs text-slate-500 truncate">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="text-slate-800 text-xs sm:text-sm truncate">
            {row.email}
          </p>
          <p className="text-xs text-slate-500">{row.phone}</p>
        </div>
      ),
    },
    {
      key: "registrationDate",
      header: "Registered",
      render: (row) => (
        <span className="whitespace-nowrap text-xs sm:text-sm">
          {formatDate(row.registrationDate)}
        </span>
      ),
    },
    {
      key: "referral",
      header: "Referral Info",
      render: (row) => (
        <div className="min-w-[150px]">
          <p className="text-xs font-mono font-medium text-violet-700">
            {row.referralCode || "-"}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {row.referredBy || "Direct Admission"}
          </p>
        </div>
      ),
    },
    {
      key: "totalPoints",
      header: "Points",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {row.totalPoints || 0}
        </span>
      ),
    },
    {
      key: "attendancePercentage",
      header: "Attendance",
      render: (row) => (
        <span className="font-medium text-slate-700">
          {row.attendancePercentage || 0}%
        </span>
      ),
    },
    {
      key: "enrolledCourses",
      header: "Enrolled Courses",
      render: (row) => (
        <div className="flex flex-wrap gap-1 min-w-[160px]">
          {(row.enrolledCourses || []).length === 0 ? (
            <span className="text-xs text-slate-400">None</span>
          ) : (
            row.enrolledCourses.map((c) => (
              <span
                key={c}
                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs"
              >
                {c}
              </span>
            ))
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status || "Active"} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Link
            href={`/students/${row.id}`}
            className="p-1.5 rounded-lg text-slate-500 hover:text-violet-600 hover:bg-violet-50"
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            title="Edit student"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleStatus(row)}
            className={`p-1.5 rounded-lg cursor-pointer ${
              row.status === "Active"
                ? "text-emerald-600 hover:bg-emerald-50"
                : "text-slate-400 hover:bg-slate-100"
            }`}
            title={row.status === "Active" ? "Deactivate" : "Activate"}
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        subtitle="Manage enrolled students, referral codes, points balances, and account status."
        actions={
          <Link href="/students/add">
            <Button>
              <Plus className="w-4 h-4" />
              Add Student
            </Button>
          </Link>
        }
      />

      {actionError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {actionError}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <Input
              placeholder="Search by name, email, phone, or ID..."
              icon={Search}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-violet-600"
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-violet-600"
            aria-label="Filter by course"
          >
            <option value="All">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.title}>
                {c.title}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-700"
              aria-label="Registration date from"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-700"
              aria-label="Registration date to"
            />
          </div>
        </div>
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Showing <strong>{filtered.length}</strong> students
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

      <DataTable
        columns={columns}
        data={paginated}
        loading={loading}
        error={error}
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      <Modal
        open={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title="Edit Student Record"
        description={editingStudent ? `ID: ${editingStudent.id}` : ""}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditingStudent(null)}
            >
              Cancel
            </Button>
            <Button type="submit" form="edit-student-form" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </>
        }
      >
        <form id="edit-student-form" onSubmit={saveEdit} className="space-y-4">
          <Input
            label="Full Name"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
          />
          <Input
            label="Mobile Number"
            value={editForm.phone}
            onChange={(e) =>
              setEditForm({ ...editForm, phone: e.target.value })
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Account Status
            </label>
            <select
              value={editForm.status}
              onChange={(e) =>
                setEditForm({ ...editForm, status: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
}
