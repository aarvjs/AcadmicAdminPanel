"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { loginAdmin } from "@/lib/services/authService";
import { isValidEmail, validatePassword } from "@/utils/validators";

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid email address";
    }

    const pwError = validatePassword(form.password);
    if (pwError) nextErrors.password = pwError;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setSubmitting(true);
      await loginAdmin(form);
      router.replace("/dashboard");
    } catch (err) {
      setAuthError(
        err?.message || "Sign in failed. Please check your admin credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Admin Sign In</h2>
        <p className="text-sm text-slate-500 mt-1">
          Sign in with your administrator account to manage IPS(T) Academy.
        </p>
      </div>

      {authError && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {authError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email Address"
          name="email"
          type="email"
          placeholder="admin@ipstacademy.in"
          icon={Mail}
          value={form.email}
          error={errors.email}
          onChange={(e) => {
            setForm({ ...form, email: e.target.value });
            if (errors.email) setErrors({ ...errors, email: "" });
          }}
        />

        <Input
          label="Password"
          name="password"
          type={showPassword ? "text" : "password"}
          placeholder="Enter your password"
          icon={Lock}
          value={form.password}
          error={errors.password}
          onChange={(e) => {
            setForm({ ...form, password: e.target.value });
            if (errors.password) setErrors({ ...errors, password: "" });
          }}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
        />

        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={(e) => setForm({ ...form, remember: e.target.checked })}
              className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            <span>Remember me</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-violet-600 hover:text-violet-700 font-medium"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={submitting}>
          {submitting ? "Signing in..." : "Login to Dashboard"}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
        Authorized staff onboarding?{" "}
        <Link
          href="/register"
          className="text-violet-600 hover:text-violet-700 font-medium"
        >
          Admin Registration
        </Link>
      </div>
    </div>
  );
}
