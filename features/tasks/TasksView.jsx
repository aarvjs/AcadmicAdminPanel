"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import DataTable from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Modal from "@/components/common/Modal";
import {
  deleteTask,
  fetchCollection,
  reviewTaskSubmissionViaFunction,
  saveTask,
} from "@/lib/services/adminFirestoreService";
import { formatDate } from "@/utils/formatters";

const TABS = [
  { id: "tasks", label: "Tasks" },
  { id: "submissions", label: "Student Submissions" },
];

export default function TasksView() {
  const [activeTab, setActiveTab] = useState("tasks");
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    instructions: "",
    deadline: "",
    rewardPoints: "15",
    status: "Active",
  });

  const [reviewingSubmission, setReviewingSubmission] = useState(null);
  const [reviewFeedback, setReviewFeedback] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCollection("tasks"),
      fetchCollection("taskSubmissions"),
    ])
      .then(([taskRows, subRows]) => {
        if (!active) return;
        setTasks(taskRows);
        setSubmissions(subRows);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load tasks.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openTaskModal = (task = null) => {
    setEditingTask(task);
    setTaskForm(
      task
        ? {
            title: task.title || "",
            description: task.description || "",
            instructions: task.instructions || "",
            deadline: task.deadline || "",
            rewardPoints: String(task.rewardPoints || 0),
            status: task.status || "Active",
          }
        : {
            title: "",
            description: "",
            instructions: "",
            deadline: "",
            rewardPoints: "15",
            status: "Active",
          }
    );
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const id = await saveTask(editingTask?.id || null, taskForm);
      const nextDoc = {
        id,
        ...taskForm,
        rewardPoints: Number(taskForm.rewardPoints) || 0,
      };
      if (editingTask) {
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTask.id ? { ...t, ...nextDoc } : t))
        );
      } else {
        setTasks((prev) => [nextDoc, ...prev]);
      }
      setTaskModalOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to save task.");
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (status) => {
    if (!reviewingSubmission) return;
    setSaving(true);
    try {
      await reviewTaskSubmissionViaFunction({
        submissionId: reviewingSubmission.id,
        status,
        feedback: reviewFeedback.trim(),
      });
      setSubmissions((prev) =>
        prev.map((s) =>
          s.id === reviewingSubmission.id
            ? { ...s, status, feedback: reviewFeedback.trim() }
            : s
        )
      );
      setReviewingSubmission(null);
      setReviewFeedback("");
    } catch (err) {
      setError(err?.message || "Failed to review submission.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Management"
        subtitle="Create text-based tasks with reward points and review student submissions."
        actions={
          <Button onClick={() => openTaskModal(null)}>
            <Plus className="w-4 h-4" />
            Create Task
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="border-b border-slate-200 flex gap-2 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "border-violet-600 text-violet-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "tasks" && (
        <DataTable
          loading={loading}
          columns={[
            {
              key: "title",
              header: "Task",
              render: (r) => (
                <div>
                  <p className="font-medium text-slate-900">{r.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                    {r.description}
                  </p>
                </div>
              ),
            },
            {
              key: "deadline",
              header: "Deadline",
              render: (r) => formatDate(r.deadline),
            },
            {
              key: "rewardPoints",
              header: "Reward Points",
              render: (r) => (
                <span className="font-semibold text-violet-700">
                  +{r.rewardPoints} pts
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status || "Active"} />,
            },
            {
              key: "actions",
              header: "Actions",
              align: "right",
              render: (r) => (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openTaskModal(r)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                    title="Edit task"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteTask(r.id);
                      setTasks((prev) => prev.filter((t) => t.id !== r.id));
                    }}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ),
            },
          ]}
          data={tasks}
        />
      )}

      {activeTab === "submissions" && (
        <DataTable
          loading={loading}
          columns={[
            { key: "studentName", header: "Student" },
            { key: "taskTitle", header: "Task" },
            {
              key: "responseText",
              header: "Student Response",
              render: (r) => (
                <p className="text-xs text-slate-600 max-w-xs line-clamp-2">
                  {r.responseText}
                </p>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (r) => <StatusBadge status={r.status} />,
            },
            {
              key: "actions",
              header: "Review",
              align: "right",
              render: (r) => (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setReviewingSubmission(r);
                    setReviewFeedback(r.feedback || "");
                  }}
                >
                  Review
                </Button>
              ),
            },
          ]}
          data={submissions}
        />
      )}

      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? "Edit Task" : "Create Task"}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setTaskModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" form="task-form" disabled={saving}>
              {saving ? "Saving..." : "Save Task"}
            </Button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleSaveTask} className="space-y-4">
          <Input
            label="Task Title *"
            value={taskForm.title}
            onChange={(e) =>
              setTaskForm({ ...taskForm, title: e.target.value })
            }
          />
          <Input
            label="Description"
            value={taskForm.description}
            onChange={(e) =>
              setTaskForm({ ...taskForm, description: e.target.value })
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Instructions
            </label>
            <textarea
              rows={3}
              value={taskForm.instructions}
              onChange={(e) =>
                setTaskForm({ ...taskForm, instructions: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Deadline"
              type="date"
              value={taskForm.deadline}
              onChange={(e) =>
                setTaskForm({ ...taskForm, deadline: e.target.value })
              }
            />
            <Input
              label="Reward Points"
              type="number"
              min="0"
              value={taskForm.rewardPoints}
              onChange={(e) =>
                setTaskForm({ ...taskForm, rewardPoints: e.target.value })
              }
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Status
              </label>
              <select
                value={taskForm.status}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, status: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
              >
                <option value="Active">Active</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewingSubmission)}
        onClose={() => setReviewingSubmission(null)}
        title="Review Task Submission"
        description={
          reviewingSubmission
            ? `${reviewingSubmission.studentName} • ${reviewingSubmission.taskTitle}`
            : ""
        }
        footer={
          <>
            <Button
              variant="danger"
              disabled={saving}
              onClick={() => handleReview("Rejected")}
            >
              <XCircle className="w-4 h-4" />
              Reject
            </Button>
            <Button
              disabled={saving}
              onClick={() => handleReview("Approved")}
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve & Credit Points
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap">
            {reviewingSubmission?.responseText}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Feedback (Optional)
            </label>
            <textarea
              rows={3}
              value={reviewFeedback}
              onChange={(e) => setReviewFeedback(e.target.value)}
              placeholder="Add evaluation feedback for the student..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
