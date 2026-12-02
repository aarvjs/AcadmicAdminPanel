"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Phone, ShieldCheck, Settings } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Avatar from "@/components/common/Avatar";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { INITIAL_ADMIN_SETTINGS } from "@/lib/mockData";

export default function AdminProfileView() {
  const [profile, setProfile] = useState({
    name: INITIAL_ADMIN_SETTINGS.adminName,
    role: INITIAL_ADMIN_SETTINGS.adminRole,
    email: INITIAL_ADMIN_SETTINGS.adminEmail,
    phone: INITIAL_ADMIN_SETTINGS.adminPhone,
  });
  const [updated, setUpdated] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setUpdated(true);
    setTimeout(() => setUpdated(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Admin Profile"
        subtitle="View and manage administrator account information."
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
          <Avatar name={profile.name} size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {profile.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
              {profile.role} • {INITIAL_ADMIN_SETTINGS.academyName}
            </p>
          </div>
        </div>
        <Link
          href="/reset-password"
          className="text-xs font-semibold text-violet-700 hover:underline"
        >
          Reset Password UI →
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
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          />
          <Input
            label="Role Title"
            value={profile.role}
            onChange={(e) => setProfile({ ...profile, role: e.target.value })}
          />
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
          />
          <Input
            label="Phone Number"
            icon={Phone}
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
          />
        </div>

        <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100">
          {updated ? (
            <p className="text-xs font-medium text-violet-700">
              Profile fields updated in current UI session.
            </p>
          ) : (
            <span />
          )}
          <Button type="submit">Update Profile Preview</Button>
        </div>
      </form>
    </div>
  );
}
