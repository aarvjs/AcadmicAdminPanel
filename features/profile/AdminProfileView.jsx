"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Phone, ShieldCheck, Settings } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Avatar from "@/components/common/Avatar";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { useAdminAuth } from "@/components/auth/AdminAuthGuard";
import { saveAdminProfileDoc } from "@/lib/services/adminFirestoreService";

export default function AdminProfileView() {
  const { user, profile } = useAdminAuth();
  const [form, setForm] = useState({
    name: profile?.name || user?.displayName || "",
    roleTitle: profile?.roleTitle || "Administrator",
    email: profile?.email || user?.email || "",
    phone: profile?.phone || "",
  });
  const [saving, setSaving] = useState(false);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    setSaving(true);
    try {
      await saveAdminProfileDoc(user.uid, {
        name: form.name.trim(),
        roleTitle: form.roleTitle.trim(),
        phone: form.phone.trim(),
      });
      setUpdated(true);
      setTimeout(() => setUpdated(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Admin Profile"
        subtitle="View and update your administrator profile in Firestore."
        actions={
          <Link href="/settings">
            <Button variant="secondary">
              <Settings className="w-4 h-4" />
              System Settings
            </Button>
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={form.name || form.email} size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {form.name || "Administrator"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
              {form.roleTitle} • IPS(T) Academy
            </p>
          </div>
        </div>
        <Link
          href="/forgot-password"
          className="text-xs font-semibold text-violet-700 hover:underline"
        >
          Change Password →
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4"
      >
        <h3 className="text-sm font-semibold text-slate-900">
          Profile Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Role Title"
            value={form.roleTitle}
            onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
          />
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            value={form.email}
            disabled
          />
          <Input
            label="Phone Number"
            icon={Phone}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
          {updated ? (
            <p className="text-xs font-medium text-emerald-700">
              Admin profile updated in Firestore.
            </p>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </Button>
        </div>
      </form>
    </div>
  );
}
