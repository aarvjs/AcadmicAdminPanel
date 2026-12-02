"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, ArrowLeft } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { validatePassword } from "@/utils/validators";

export default function ResetPasswordPage() {
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [validated, setValidated] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const pwErr = validatePassword(form.password);
    if (pwErr) nextErrors.password = pwErr;
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "Passwords do not match";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setValidated(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Reset Password</h2>
        <p className="text-sm text-slate-500 mt-1">
          Set a new strong password for your admin account.
        </p>
      </div>

      {validated ? (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <p className="text-sm font-medium text-slate-900">
            Password Validation Complete
          </p>
          <p className="text-xs text-slate-600">
            Your new password meets complexity rules. Backend token verification will finalize the update when connected.
          </p>
          <Link
            href="/login"
            className="inline-flex text-xs font-semibold text-violet-600 hover:underline"
          >
            Go to Admin Login →
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="New Password"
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
            label="Confirm New Password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Re-enter new password"
            icon={Lock}
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) =>
              setForm({ ...form, confirmPassword: e.target.value })
            }
          />
          <Button type="submit" className="w-full" size="lg">
            Update Password
          </Button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-slate-100 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Login
        </Link>
      </div>
    </div>
  );
}
