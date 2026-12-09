"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { requestAdminPasswordReset } from "@/lib/services/authService";
import { isValidEmail } from "@/utils/validators";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email address is required");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Enter a valid email address");
      return;
    }
    setError("");

    try {
      setSubmitting(true);
      await requestAdminPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err?.message || "Unable to send password reset email.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Forgot Password</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter your administrator email to receive a password reset link.
        </p>
      </div>

      {sent ? (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
          <p className="text-sm font-medium text-emerald-900">
            Reset Email Sent
          </p>
          <p className="text-xs text-emerald-800 leading-relaxed">
            If an administrator account exists for <strong>{email}</strong>, a password reset link has been sent to that inbox.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Admin Email Address"
            name="email"
            type="email"
            placeholder="admin@ipstacademy.in"
            icon={Mail}
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
          />
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={submitting}
          >
            {submitting ? "Sending..." : "Send Reset Link"}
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
