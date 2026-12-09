"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Eye, Pencil, Trash2, Power, BookOpen } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  deleteCourse,
  fetchCollection,
  seedDefaultAcademyCatalog,
  updateCourse,
} from "@/lib/services/adminFirestoreService";
import { formatCurrency } from "@/utils/formatters";

export default function CoursesView() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [editingCourse, setEditingCourse] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    duration: "",
    price: "",
    requiredPoints: "",
    purchaseRewardPoints: "",
    status: "Active",
  });
  const [deletingCourse, setDeletingCourse] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleLoadDefaults = async () => {
    try {
      setSeeding(true);
      setError("");
      await seedDefaultAcademyCatalog();
      const rows = await fetchCollection("courses");
      setCourses(rows);
    } catch (err) {
      setError(err?.message || "Failed to load default academy catalog.");
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const rows = await fetchCollection("courses");
        if (active) setCourses(rows);
      } catch (err) {
        if (active) setError(err?.message || "Failed to load courses.");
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
    return courses.filter((c) => {
      const matchesQuery =
        !q ||
        (c.title || "").toLowerCase().includes(q) ||
        (c.shortDescription || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || c.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const toggleStatus = async (course) => {
    const nextStatus = course.status === "Active" ? "Inactive" : "Active";
    await updateCourse(course.id, { status: nextStatus });
    setCourses((prev) =>
      prev.map((c) => (c.id === course.id ? { ...c, status: nextStatus } : c))
    );
  };

  const openEdit = (course) => {
    setEditingCourse(course);
    setEditForm({
      title: course.title || "",
      duration: course.duration || "",
      price: String(course.price || 0),
      requiredPoints: String(course.requiredPoints || course.rewardPoints || 0),
      purchaseRewardPoints: String(course.purchaseRewardPoints || 0),
      status: course.status || "Active",
    });
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingCourse || !editForm.title.trim()) return;
    try {
      setSaving(true);
      const payload = {
        title: editForm.title.trim(),
        duration: editForm.duration.trim(),
        price: Number(editForm.price) || 0,
        requiredPoints: Number(editForm.requiredPoints) || 0,
        purchaseRewardPoints: Number(editForm.purchaseRewardPoints) || 0,
        rewardPoints: Number(editForm.requiredPoints) || 0,
        status: editForm.status,
      };
      await updateCourse(editingCourse.id, payload);
      setCourses((prev) =>
        prev.map((c) => (c.id === editingCourse.id ? { ...c, ...payload } : c))
      );
      setEditingCourse(null);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingCourse) return;
    await deleteCourse(deletingCourse.id);
    setCourses((prev) => prev.filter((c) => c.id !== deletingCourse.id));
    setDeletingCourse(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Management"
        subtitle="Manage text-based academy courses, pricing, required points, and enrollment status."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleLoadDefaults}
              disabled={seeding}
            >
              {seeding ? "Loading Catalog..." : "Load Default Courses"}
            </Button>
            <Link href="/courses/add">
              <Button>
                <Plus className="w-4 h-4" />
                Add Course
              </Button>
            </Link>
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search courses by name or description..."
            icon={Search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-violet-600"
          aria-label="Filter courses by status"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-56 bg-white rounded-xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="bg-white rounded-xl border border-rose-200 p-8 text-center text-sm text-rose-600">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No courses found. Create your first course to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 flex flex-col justify-between space-y-4 hover:border-violet-200 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <StatusBadge status={course.status || "Active"} />
                </div>

                <Link
                  href={`/courses/${course.id}`}
                  className="text-base font-semibold text-slate-900 hover:text-violet-700 block"
                >
                  {course.title}
                </Link>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                  {course.shortDescription}
                </p>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-400">Duration</p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {course.duration}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Price</p>
                    <p className="font-medium text-slate-800 mt-0.5">
                      {formatCurrency(course.price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Req. Points</p>
                    <p className="font-semibold text-violet-700 mt-0.5">
                      {course.requiredPoints || course.rewardPoints || 0} pts
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <Link
                    href={`/courses/${course.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View ({course.enrolledCount || 0} enrolled)
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                      title="Edit course"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatus(course)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        course.status === "Active"
                          ? "text-emerald-600 hover:bg-emerald-50"
                          : "text-slate-400 hover:bg-slate-100"
                      }`}
                      title={
                        course.status === "Active"
                          ? "Deactivate course"
                          : "Activate course"
                      }
                    >
                      <Power className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingCourse(course)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Delete course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        title="Edit Course"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingCourse(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-course-form" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </>
        }
      >
        <form id="edit-course-form" onSubmit={saveEdit} className="space-y-4">
          <Input
            label="Course Name"
            value={editForm.title}
            onChange={(e) =>
              setEditForm({ ...editForm, title: e.target.value })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Duration"
              value={editForm.duration}
              onChange={(e) =>
                setEditForm({ ...editForm, duration: e.target.value })
              }
            />
            <Input
              label="Price (₹)"
              type="number"
              value={editForm.price}
              onChange={(e) =>
                setEditForm({ ...editForm, price: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Required Points (Redemption)"
              type="number"
              value={editForm.requiredPoints}
              onChange={(e) =>
                setEditForm({ ...editForm, requiredPoints: e.target.value })
              }
            />
            <Input
              label="Purchase Reward Points"
              type="number"
              value={editForm.purchaseRewardPoints}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  purchaseRewardPoints: e.target.value,
                })
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Course Status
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

      <Modal
        open={Boolean(deletingCourse)}
        onClose={() => setDeletingCourse(null)}
        title="Delete Course"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeletingCourse(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <strong>{deletingCourse?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}
