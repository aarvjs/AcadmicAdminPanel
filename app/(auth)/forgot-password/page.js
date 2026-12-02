"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { isValidEmail } from "@/utils/validators";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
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
    setSubmitted(true);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Forgot Password</h2>
        <p className="text-sm text-slate-500 mt-1">
          Enter your administrator email to request a password reset link.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <p className="text-sm font-medium text-slate-900">
            Reset Request Preview
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Once the authentication service is connected, a password reset link will be dispatched to <strong>{email}</strong>.
          </p>
          <div className="flex items-center gap-4 pt-1">
            <Link
              href="/reset-password"
              className="text-xs font-semibold text-violet-600 hover:underline"
            >
              Preview Reset Password Screen →
            </Link>
          </div>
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
          <Button type="submit" className="w-full" size="lg">
            Continue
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
