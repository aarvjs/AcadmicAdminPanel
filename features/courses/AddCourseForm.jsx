"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { validateRequired } from "@/utils/validators";

const THUMBNAIL_OPTIONS = [
  { label: "Networking", value: "/images/course-networking.svg" },
  { label: "Cloud Computing", value: "/images/course-cloud.svg" },
  { label: "Cyber Security", value: "/images/course-security.svg" },
  { label: "Systems & Linux", value: "/images/course-systems.svg" },
];

export default function AddCourseForm() {
  const [form, setForm] = useState({
    title: "",
    thumbnail: THUMBNAIL_OPTIONS[0].value,
    shortDescription: "",
    fullDescription: "",
    duration: "",
    price: "",
    rewardPoints: "",
    status: "Active",
  });
  const [errors, setErrors] = useState({});
  const [validatedCourse, setValidatedCourse] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    const titleErr = validateRequired(form.title, "Course title");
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
    if (form.rewardPoints === "" || Number(form.rewardPoints) < 0) {
      nextErrors.rewardPoints = "Enter valid reward points";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setValidatedCourse({ ...form });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Add New Course"
        subtitle="Configure course details, pricing, and reward points."
        actions={
          <Link href="/courses">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Courses
            </Button>
          </Link>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5"
      >
        <Input
          label="Course Title *"
          name="title"
          placeholder="e.g. Cisco CCNA Enterprise"
          value={form.title}
          error={errors.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Course Thumbnail
            </label>
            <select
              value={form.thumbnail}
              onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
            >
              {THUMBNAIL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="relative h-24 rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
            <Image
              src={form.thumbnail}
              alt="Thumbnail preview"
              fill
              className="object-cover"
            />
          </div>
        </div>

        <Input
          label="Short Description *"
          name="shortDescription"
          placeholder="Concise one-line summary for course cards"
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
            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600 ${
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
            label="Price (₹) *"
            name="price"
            type="number"
            placeholder="24000"
            value={form.price}
            error={errors.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          <Input
            label="Reward Points *"
            name="rewardPoints"
            type="number"
            placeholder="120"
            value={form.rewardPoints}
            error={errors.rewardPoints}
            onChange={(e) =>
              setForm({ ...form, rewardPoints: e.target.value })
            }
          />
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
        </div>

        <div className="pt-2 flex flex-wrap justify-end gap-3 border-t border-slate-100">
          <Link href="/courses">
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit">Validate Course Form</Button>
        </div>
      </form>

      {validatedCourse && (
        <div className="bg-white rounded-xl border border-violet-200 p-5 text-xs text-slate-600">
          <p className="text-sm font-semibold text-slate-900 mb-1">
            Course Form Validated
          </p>
          <p>
            <strong>{validatedCourse.title}</strong> ({validatedCourse.duration}) — ₹{validatedCourse.price}, {validatedCourse.rewardPoints} reward points. Ready for backend API persistence.
          </p>
        </div>
      )}
    </div>
  );
}
