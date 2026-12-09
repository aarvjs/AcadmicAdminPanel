"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  User,
} from "lucide-react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  registerAdmin,
  verifyCurrentAdminSession,
} from "@/lib/services/authService";
import {
  isValidEmail,
  isValidPhone,
  validatePassword,
  validateRequired,
} from "@/utils/validators";

export default function AdminRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pendingInfo, setPendingInfo] = useState(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const nextErrors = {};

    const nameErr = validateRequired(form.name, "Admin name");
    if (nameErr) nextErrors.name = nameErr;

    if (!form.email.trim()) {
      nextErrors.email = "Email address is required";
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = "Enter a valid email address";
    }

    if (!form.phone.trim()) {
      nextErrors.phone = "Phone number is required";
    } else if (!isValidPhone(form.phone)) {
      nextErrors.phone = "Enter a valid 9-15 digit phone number";
    }

    const pwErr = validatePassword(form.password);
    if (pwErr) nextErrors.password = pwErr;

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    try {
      setSubmitting(true);
      const res = await registerAdmin(form);
      if (res.activated) {
        router.replace("/dashboard");
      } else {
        setPendingInfo(res);
      }
    } catch (err) {
      setSubmitError(
        err?.message || "Registration failed. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUid = async () => {
    if (!pendingInfo?.uid) return;
    await navigator.clipboard.writeText(pendingInfo.uid);
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 2000);
  };

  const handleVerifyAccess = async () => {
    try {
      setCheckingAccess(true);
      setSubmitError("");
      const res = await verifyCurrentAdminSession();
      if (res.isAdmin) {
        router.replace("/dashboard");
      } else {
        setSubmitError(
          `Admin access not active yet. Ensure document ID "${pendingInfo?.uid}" exists in Firestore "admins" collection with status: "Active".`
        );
      }
    } catch (err) {
      setSubmitError(err?.message || "Unable to verify admin access.");
    } finally {
      setCheckingAccess(false);
    }
  };

  if (pendingInfo) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Admin Account Registered
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {pendingInfo.email} has been created in Firebase Authentication.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5 text-xs text-amber-900">
          <p className="font-semibold">
            One Final Step to Activate Admin Permissions:
          </p>
          <p className="leading-relaxed">
            For security, public sign-ups do not automatically receive admin rights. Open{" "}
            <span className="font-semibold">
              Firebase Console → Firestore Database → admins
            </span>{" "}
            collection and create a document with this exact Document ID:
          </p>
          <div className="flex items-center justify-between gap-2 bg-white border border-amber-200 rounded-lg px-3 py-2 font-mono text-[11px] text-slate-800">
            <span className="truncate">{pendingInfo.uid}</span>
            <button
              type="button"
              onClick={handleCopyUid}
              className="inline-flex items-center gap-1 text-violet-700 font-sans font-medium hover:underline shrink-0 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copiedUid ? "Copied" : "Copy UID"}
            </button>
          </div>
          <p className="text-[11px] text-amber-800">
            Add fields: <code>uid: &quot;{pendingInfo.uid}&quot;</code>,{" "}
            <code>email: &quot;{pendingInfo.email}&quot;</code>,{" "}
            <code>status: &quot;Active&quot;</code>.
          </p>
        </div>

        {submitError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
            {submitError}
          </div>
        )}

        <div className="space-y-2.5">
          <Button
            className="w-full"
            size="lg"
            onClick={handleVerifyAccess}
            disabled={checkingAccess}
          >
            {checkingAccess
              ? "Checking Admin Access..."
              : "Verify & Open Dashboard"}
          </Button>
          <Link href="/login" className="block">
            <Button variant="secondary" className="w-full" size="md">
              Go to Admin Login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-slate-900">
          Admin Registration
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Create your administrator account for IPS(T) Academy Rewards.
        </p>
      </div>

      <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-800 leading-relaxed">
          Controlled admin onboarding: new registrations require activation in the Firebase Console <code>admins</code> collection before accessing the dashboard.
        </p>
      </div>

      {submitError && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Admin Name"
          name="name"
          placeholder="e.g. IPS(T) Administrator"
          icon={User}
          value={form.name}
          error={errors.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Input
          label="Email Address"
          name="email"
          type="email"
          placeholder="ipst@gmail.com"
          icon={Mail}
          value={form.email}
          error={errors.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Input
          label="Phone Number"
          name="phone"
          type="tel"
          placeholder="Enter mobile number"
          icon={Phone}
          value={form.phone}
          error={errors.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={submitting}
        >
          {submitting ? "Creating Account..." : "Register Admin"}
        </Button>
      </form>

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
