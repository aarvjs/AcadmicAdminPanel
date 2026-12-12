"use client";

import { useEffect, useState } from "react";
import {
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Power,
  Save,
  Trash2,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  DEFAULT_ACADEMY_PROGRAMS,
  fetchProgramsConfig,
  saveProgramsConfig,
} from "@/lib/services/adminFirestoreService";

export default function ProgramsView() {
  const [programs, setPrograms] = useState(DEFAULT_ACADEMY_PROGRAMS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [deletingProgram, setDeletingProgram] = useState(null);
  const [form, setForm] = useState({
    name: "",
    displayLabel: "",
    semestersText: "Semester 1, Semester 2, Semester 3, Semester 4",
    status: "Active",
  });

  useEffect(() => {
    let active = true;
    fetchProgramsConfig()
      .then((rows) => {
        if (active) setPrograms(rows);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load programs.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistPrograms = async (nextList, message) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveProgramsConfig(nextList);
      setPrograms(saved);
      setNotice(message);
    } catch (err) {
      setError(err?.message || "Failed to save programs to Firestore.");
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditingProgram(null);
    setForm({
      name: "",
      displayLabel: "",
      semestersText: "Semester 1, Semester 2, Semester 3, Semester 4",
      status: "Active",
    });
    setModalOpen(true);
  };

  const openEdit = (prog) => {
    setEditingProgram(prog);
    setForm({
      name: prog.name || "",
      displayLabel: prog.displayLabel || "",
      semestersText: (prog.semesters || []).join(", "),
      status: prog.status || "Active",
    });
    setModalOpen(true);
  };

  const applySemesterCountPreset = (count) => {
    const list = Array.from({ length: count }, (_, i) => `Semester ${i + 1}`);
    setForm((prev) => ({ ...prev, semestersText: list.join(", ") }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = form.name.trim();
    if (!cleanName) return;

    const semesters = form.semestersText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (semesters.length === 0) {
      setError("Please add at least one semester (e.g. Semester 1).");
      return;
    }

    const nextItem = {
      id: editingProgram?.id || `prog-${Date.now()}`,
      name: cleanName,
      displayLabel:
        form.displayLabel.trim() || `${cleanName} (${semesters.length} Semesters)`,
      semesters,
      status: form.status,
    };

    const nextList = editingProgram
      ? programs.map((p) => (p.id === editingProgram.id ? nextItem : p))
      : [...programs, nextItem];

    setModalOpen(false);
    await persistPrograms(
      nextList,
      `${cleanName} (${semesters.length} Semesters) saved & synced with Student App.`
    );
  };

  const toggleStatus = async (prog) => {
    const nextStatus = prog.status === "Active" ? "Inactive" : "Active";
    const nextList = programs.map((p) =>
      p.id === prog.id ? { ...p, status: nextStatus } : p
    );
    await persistPrograms(
      nextList,
      `${prog.name} marked as ${nextStatus}.`
    );
  };

  const confirmDelete = async () => {
    if (!deletingProgram) return;
    const nextList = programs.filter((p) => p.id !== deletingProgram.id);
    const removedName = deletingProgram.name;
    setDeletingProgram(null);
    await persistPrograms(nextList, `Removed ${removedName}.`);
  };

  const totalSemesters = programs.reduce(
    (sum, p) => sum + (p.semesters?.length || 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programs & Semesters"
        subtitle="Create and manage academy programs and semesters. Changes sync directly to Attendance and Student App."
        actions={
          <Button onClick={openAdd} disabled={saving}>
            <Plus className="w-4 h-4" />
            Add Program
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Active Programs"
          value={programs.filter((p) => p.status === "Active").length}
          subtext={`${programs.length} total configured`}
          icon={GraduationCap}
          accent="violet"
        />
        <StatCard
          label="Configured Semesters"
          value={totalSemesters}
          subtext="Used across Attendance & Student App"
          icon={Layers}
          accent="emerald"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 bg-white rounded-xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {programs.map((prog) => (
            <div
              key={prog.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      {prog.name}
                    </h2>
                    <StatusBadge status={prog.status || "Active"} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Student App Label: {prog.displayLabel}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(prog)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 cursor-pointer"
                    aria-label="Edit program"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatus(prog)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 cursor-pointer"
                    aria-label="Toggle program status"
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingProgram(prog)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    aria-label="Delete program"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Semesters ({(prog.semesters || []).length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {(prog.semesters || []).map((sem) => (
                    <span
                      key={sem}
                      className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-100 text-xs font-semibold"
                    >
                      {sem}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProgram ? "Edit Program & Semesters" : "Create New Program"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Program Name *"
            placeholder="e.g. 2-Year Program or 1-Year Cloud Diploma"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Student App Display Label (Optional)"
            placeholder="e.g. 2-Year Program (4 Semester Tests)"
            value={form.displayLabel}
            onChange={(e) => setForm({ ...form, displayLabel: e.target.value })}
          />
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-700">
                Semesters (comma separated) *
              </label>
              <div className="flex items-center gap-1.5">
                {[2, 4, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => applySemesterCountPreset(n)}
                    className="px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-100 hover:bg-violet-50 hover:text-violet-700 text-slate-600 cursor-pointer"
                  >
                    {n} Sems
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={2}
              value={form.semestersText}
              onChange={(e) =>
                setForm({ ...form, semestersText: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
              placeholder="Semester 1, Semester 2, Semester 3, Semester 4"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Program"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingProgram)}
        onClose={() => setDeletingProgram(null)}
        title="Delete Program"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeletingProgram(null)}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Remove <strong className="text-slate-900">{deletingProgram?.name}</strong>? Existing student records will keep their program label unchanged.
        </p>
      </Modal>
    </div>
  );
}
