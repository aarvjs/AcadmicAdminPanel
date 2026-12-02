"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Mail, Phone, User, Tag, Coins } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { COURSES } from "@/lib/mockData";
import { isValidEmail, isValidPhone, validateRequired } from "@/utils/validators";

export default function AddStudentForm() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    referralCode: "",
    initialPoints: "",
    courseId: "",
  });
  const [errors, setErrors] = useState({});
  const [validatedPreview, setValidatedPreview] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    const nameErr = validateRequired(form.fullName, "Full name");
    if (nameErr) nextErrors.fullName = nameErr;

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid email address";
    }

    if (!form.mobile.trim()) {
      nextErrors.mobile = "Mobile number is required";
    } else if (!isValidPhone(form.mobile)) {
      nextErrors.mobile = "Enter a valid 10-digit mobile number";
    }

    if (
      form.initialPoints !== "" &&
      (Number.isNaN(Number(form.initialPoints)) || Number(form.initialPoints) < 0)
    ) {
      nextErrors.initialPoints = "Initial points must be 0 or greater";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setValidatedPreview({ ...form });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Add New Student"
        subtitle="Create a student profile for academy enrollment and student app access."
        actions={
          <Link href="/students">
            <Button variant="secondary">
              <ArrowLeft className="w-4 h-4" />
              Back to Students
            </Button>
          </Link>
        }
      />

      <div className="rounded-xl bg-violet-50 border border-violet-200 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-violet-900 leading-relaxed">
          Students created here will access the student mobile application using their registered email or mobile number through the configured authentication flow. No login credentials are generated or exposed in the admin UI.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name *"
            name="fullName"
            placeholder="e.g. Rohan Verma"
            icon={User}
            value={form.fullName}
            error={errors.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Input
            label="Mobile Number *"
            name="mobile"
            type="tel"
            placeholder="10-digit mobile number"
            icon={Phone}
            value={form.mobile}
            error={errors.mobile}
            onChange={(e) => setForm({ ...form, mobile: e.target.value })}
          />
        </div>

        <Input
          label="Email Address *"
          name="email"
          type="email"
          placeholder="student@ipst.ac.in"
          icon={Mail}
          value={form.email}
          error={errors.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Referral Code (Optional)"
            name="referralCode"
            placeholder="e.g. RAHUL245"
            icon={Tag}
            value={form.referralCode}
            onChange={(e) => setForm({ ...form, referralCode: e.target.value })}
          />
          <Input
            label="Initial Points (Optional)"
            name="initialPoints"
            type="number"
            min="0"
            placeholder="0"
            icon={Coins}
            value={form.initialPoints}
            error={errors.initialPoints}
            onChange={(e) =>
              setForm({ ...form, initialPoints: e.target.value })
            }
          />
        </div>

        <div>
          <label
            htmlFor="course-assignment"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Course Assignment (Optional)
          </label>
          <select
            id="course-assignment"
            value={form.courseId}
            onChange={(e) => setForm({ ...form, courseId: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-600"
          >
            <option value="">No initial course assigned</option>
            {COURSES.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} ({course.duration})
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
          <Link href="/students">
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit">Validate Student Form</Button>
        </div>
      </form>

      {validatedPreview && (
        <div className="bg-white rounded-xl border border-violet-200 p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Form Ready for Integration
          </h3>
          <p className="text-xs text-slate-600">
            Validated profile for <strong>{validatedPreview.fullName}</strong> ({validatedPreview.email}, {validatedPreview.mobile}). Connect the backend student provisioning API to persist records.
          </p>
        </div>
      )}
    </div>
  );
}
