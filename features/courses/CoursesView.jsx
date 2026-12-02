"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, Eye, Pencil, Trash2, Power } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import { COURSES } from "@/lib/mockData";
import { formatCurrency } from "@/utils/formatters";

export default function CoursesView() {
  const [courses, setCourses] = useState(COURSES);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [editingCourse, setEditingCourse] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    duration: "",
    price: "",
    rewardPoints: "",
    status: "Active",
  });
  const [deletingCourse, setDeletingCourse] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesQuery =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.shortDescription.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || c.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [courses, search, statusFilter]);

  const toggleStatus = (id) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, status: c.status === "Active" ? "Inactive" : "Active" }
          : c
      )
    );
  };

  const openEdit = (course) => {
    setEditingCourse(course);
    setEditForm({
      title: course.title,
      duration: course.duration,
      price: String(course.price),
      rewardPoints: String(course.rewardPoints),
      status: course.status,
    });
  };

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editingCourse || !editForm.title.trim()) return;
    setCourses((prev) =>
      prev.map((c) =>
        c.id === editingCourse.id
          ? {
              ...c,
              title: editForm.title,
              duration: editForm.duration,
              price: Number(editForm.price) || c.price,
              rewardPoints: Number(editForm.rewardPoints) || c.rewardPoints,
              status: editForm.status,
            }
          : c
      )
    );
    setEditingCourse(null);
  };

  const confirmDelete = () => {
    if (!deletingCourse) return;
    setCourses((prev) => prev.filter((c) => c.id !== deletingCourse.id));
    setDeletingCourse(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Management"
        subtitle="Manage academy courses, pricing, certification reward points, and enrollment status."
        actions={
          <Link href="/courses/add">
            <Button>
              <Plus className="w-4 h-4" />
              Add Course
            </Button>
          </Link>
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

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No courses match your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col hover:border-violet-200 transition-colors"
            >
              <div className="relative h-40 bg-slate-50 border-b border-slate-100">
                <Image
                  src={course.thumbnail}
                  alt={course.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute top-3 right-3">
                  <StatusBadge status={course.status} />
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/courses/${course.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-violet-700"
                    >
                      {course.title}
                    </Link>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 text-xs font-semibold border border-violet-200">
                      {course.rewardPoints} pts
                    </span>
                  </div>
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
                      <p className="text-slate-400">Enrolled</p>
                      <p className="font-medium text-slate-800 mt-0.5">
                        {course.enrolledCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <Link
                      href={`/courses/${course.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Details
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
                        onClick={() => toggleStatus(course.id)}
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
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        open={Boolean(editingCourse)}
        onClose={() => setEditingCourse(null)}
        title="Edit Course"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingCourse(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-course-form">
              Save Changes
            </Button>
          </>
        }
      >
        <form id="edit-course-form" onSubmit={saveEdit} className="space-y-4">
          <Input
            label="Course Title"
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
              label="Reward Points"
              type="number"
              value={editForm.rewardPoints}
              onChange={(e) =>
                setEditForm({ ...editForm, rewardPoints: e.target.value })
              }
            />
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
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingCourse)}
        onClose={() => setDeletingCourse(null)}
        title="Delete Course"
        description="This removes the course from the current admin session preview."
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
