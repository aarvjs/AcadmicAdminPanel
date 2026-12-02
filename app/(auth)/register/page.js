"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, Phone, ShieldAlert, User } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  isValidEmail,
  isValidPhone,
  validatePassword,
  validateRequired,
} from "@/utils/validators";

export default function AdminRegisterPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    inviteToken: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    const nameErr = validateRequired(form.name, "Admin name");
    if (nameErr) nextErrors.name = nameErr;

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid institutional email";
    }

    if (!form.phone.trim()) {
      nextErrors.phone = "Phone number is required";
    } else if (!isValidPhone(form.phone)) {
      nextErrors.phone = "Enter a valid 10-digit phone number";
    }

    const tokenErr = validateRequired(form.inviteToken, "Onboarding authorization code");
    if (tokenErr) nextErrors.inviteToken = tokenErr;

    const pwErr = validatePassword(form.password);
    if (pwErr) nextErrors.password = pwErr;

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitted(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-slate-900">
          Admin Onboarding
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Controlled administrator account registration.
        </p>
      </div>

      <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-800 leading-relaxed">
          Public registration is disabled in production. New administrator accounts require an authorization code issued by a Super Administrator.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-xl bg-violet-50 border border-violet-200 p-4 text-sm text-slate-700 space-y-3">
          <p className="font-semibold text-violet-900">
            Validation Passed (UI Preview)
          </p>
          <p className="text-xs text-slate-600">
            All onboarding fields for <strong>{form.name}</strong> ({form.email}) are validated. Connect the backend onboarding endpoint in the integration phase to provision credentials.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center text-xs font-semibold text-violet-700 hover:underline"
          >
            Return to Sign In →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Admin Name"
            name="name"
            placeholder="e.g. Siddharth Mehta"
            icon={User}
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Email Address"
            name="email"
            type="email"
            placeholder="name@ipstacademy.in"
            icon={Mail}
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Phone Number"
            name="phone"
            type="tel"
            placeholder="10-digit mobile number"
            icon={Phone}
            value={form.phone}
            error={errors.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            label="Authorization Invite Code"
            name="inviteToken"
            placeholder="Issued by Super Admin"
            icon={ShieldAlert}
            value={form.inviteToken}
            error={errors.inviteToken}
            onChange={(e) => setForm({ ...form, inviteToken: e.target.value })}
          />
          <Input
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Minimum 8 characters"
            icon={Lock}
            value={form.password}
            error={errors.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            }
          />
          <Input
            label="Confirm Password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Re-enter password"
            icon={Lock}
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) =>
              setForm({ ...form, confirmPassword: e.target.value })
            }
          />
          <Button type="submit" className="w-full" size="lg">
            Validate Onboarding Form
          </Button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
        Already have an admin account?{" "}
        <Link
          href="/login"
          className="text-violet-600 hover:text-violet-700 font-medium"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}
