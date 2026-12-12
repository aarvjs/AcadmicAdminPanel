"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Info, Mail, Phone, User, Tag, Coins } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  DEFAULT_ACADEMY_PROGRAMS,
  createStudentViaFunction,
  fetchProgramsConfig,
} from "@/lib/services/adminFirestoreService";
import { isValidEmail, isValidPhone, validateRequired } from "@/utils/validators";

export default function AddStudentForm() {
  const [programs, setPrograms] = useState(DEFAULT_ACADEMY_PROGRAMS);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    referralCode: "",
    initialPoints: "",
    program: DEFAULT_ACADEMY_PROGRAMS[1]?.name || "3-Year Program",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    fetchProgramsConfig()
      .then((rows) => {
        const active = (rows || []).filter((p) => p.status !== "Inactive");
        if (active.length > 0) {
          setPrograms(active);
          setForm((prev) => ({
            ...prev,
            program: active.some((p) => p.name === prev.program)
              ? prev.program
              : active[0].name,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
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

    try {
      setSubmitting(true);
      const res = await createStudentViaFunction({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        referralCode: form.referralCode.trim(),
        initialPoints: form.initialPoints ? Number(form.initialPoints) : 0,
        program: form.program,
      });
      setCreatedResult(res);
      setForm({
        fullName: "",
        email: "",
        mobile: "",
        referralCode: "",
        initialPoints: "",
        program: programs[0]?.name || "3-Year Program",
      });
    } catch (err) {
      setSubmitError(
        err?.message || "Unable to create student account via Firebase."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Add New Student"
        subtitle="Create a student profile in Firebase Auth and Firestore under an academy program."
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
          Student accounts are provisioned directly in Firebase Auth & Firestore. A password setup email is automatically sent so the student can sign into the IPST Student App.
        </p>
      </div>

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
            htmlFor="program-assignment"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Academy Program *
          </label>
          <select
            id="program-assignment"
            value={form.program}
            onChange={(e) => setForm({ ...form, program: e.target.value })}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-violet-600"
          >
            {programs.map((prog) => (
              <option key={prog.id} value={prog.name}>
                {prog.displayLabel || prog.name}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100">
          <Link href="/students">
            <Button variant="secondary">Cancel</Button>
          </Link>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating Student..." : "Create Student Account"}
          </Button>
        </div>
      </form>

      {createdResult && (
        <div className="bg-white rounded-xl border border-emerald-200 p-5 space-y-2">
          <h3 className="text-sm font-semibold text-emerald-900">
            Student Account Provisioned
          </h3>
          <p className="text-xs text-slate-600">
            Student ID: <strong>{createdResult.studentId}</strong> • Referral Code:{" "}
            <strong className="font-mono">{createdResult.referralCode}</strong>
          </p>
          {createdResult.passwordSetupEmailSentTo && (
            <p className="text-xs text-emerald-700">
              A password setup email has been sent to{" "}
              <strong>{createdResult.passwordSetupEmailSentTo}</strong> so the
              student can set their password and sign into the Flutter app.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
