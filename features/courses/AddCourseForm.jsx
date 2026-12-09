"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { createCourse } from "@/lib/services/adminFirestoreService";
import { validateRequired } from "@/utils/validators";

export default function AddCourseForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    shortDescription: "",
    fullDescription: "",
    duration: "",
    price: "",
    requiredPoints: "",
    purchaseRewardPoints: "",
    pointsPurchaseEnabled: true,
    directPurchaseEnabled: true,
    hybridPurchaseEnabled: false,
    status: "Active",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const nextErrors = {};

    const titleErr = validateRequired(form.title, "Course name");
    if (titleErr) nextErrors.title = titleErr;

    const shortErr = validateRequired(form.shortDescription, "Short description");
    if (shortErr) nextErrors.shortDescription = shortErr;

    const fullErr = validateRequired(form.fullDescription, "Full description");
    if (fullErr) nextErrors.fullDescription = fullErr;

    const durErr = validateRequired(form.duration, "Course duration");
    if (durErr) nextErrors.duration = durErr;

    if (!form.price || Number(form.price) <= 0) {
      nextErrors.price = "Enter a valid course price";
    }
    if (form.requiredPoints === "" || Number(form.requiredPoints) < 0) {
      nextErrors.requiredPoints = "Enter valid required points";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setSubmitting(true);
      await createCourse(form);
      router.push("/courses");
    } catch (err) {
      setSubmitError(err?.message || "Unable to save course.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Add New Course"
        subtitle="Create a text-based course record with configurable pricing, points, and purchase modes."
        actions={
          <Link href="/courses">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Courses
            </Button>
          </Link>
        }
      />

      {submitError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {submitError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5"
      >
        <Input
          label="Course Name *"
          name="title"
          placeholder="e.g. CCNA (Networking)"
          value={form.title}
          error={errors.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <Input
          label="Short Description *"
          name="shortDescription"
          placeholder="Concise one-line summary for course listings"
          value={form.shortDescription}
          error={errors.shortDescription}
          onChange={(e) =>
            setForm({ ...form, shortDescription: e.target.value })
          }
        />

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Full Description *
          </label>
          <textarea
            rows={4}
            placeholder="Detailed curriculum overview, outcomes, and certification track details..."
            value={form.fullDescription}
            onChange={(e) =>
              setForm({ ...form, fullDescription: e.target.value })
            }
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-600 ${
              errors.fullDescription ? "border-rose-400" : "border-slate-200"
            }`}
          />
          {errors.fullDescription && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.fullDescription}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="Duration *"
            name="duration"
            placeholder="e.g. 6 Months"
            value={form.duration}
            error={errors.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
          />
          <Input
            label="Course Price (₹) *"
            name="price"
            type="number"
            placeholder="24000"
            value={form.price}
            error={errors.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          <Input
            label="Required Points *"
            name="requiredPoints"
            type="number"
            placeholder="120"
            value={form.requiredPoints}
            error={errors.requiredPoints}
            onChange={(e) =>
              setForm({ ...form, requiredPoints: e.target.value })
            }
          />
          <Input
            label="Purchase Reward Pts"
            name="purchaseRewardPoints"
            type="number"
            placeholder="60"
            value={form.purchaseRewardPoints}
            onChange={(e) =>
              setForm({ ...form, purchaseRewardPoints: e.target.value })
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-slate-600">
              Enabled Purchase Methods
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.pointsPurchaseEnabled}
                  onChange={(e) =>
                    setForm({ ...form, pointsPurchaseEnabled: e.target.checked })
                  }
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>Points</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.directPurchaseEnabled}
                  onChange={(e) =>
                    setForm({ ...form, directPurchaseEnabled: e.target.checked })
                  }
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>Direct Payment</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hybridPurchaseEnabled}
                  onChange={(e) =>
                    setForm({ ...form, hybridPurchaseEnabled: e.target.checked })
                  }
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>Hybrid</span>
              </label>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap justify-end gap-3 border-t border-slate-100">
          <Link href="/courses">
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating..." : "Create Course"}
          </Button>
        </div>
      </form>
    </div>
  );
}
