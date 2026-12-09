"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import { useAdminAuth } from "@/components/auth/AdminAuthGuard";
import {
  fetchSettingsBundle,
  saveAdminProfileDoc,
  saveAttendanceRules,
  saveSettingsDoc,
} from "@/lib/services/adminFirestoreService";

const DEFAULT_TIERS = [
  { id: "tier-1", points: 100, amount: 10, label: "Starter Conversion" },
  { id: "tier-2", points: 500, amount: 50, label: "Standard Conversion" },
  { id: "tier-3", points: 1000, amount: 100, label: "Premium Conversion" },
];

export default function SettingsView() {
  const { user, profile } = useAdminAuth();
  const [settings, setSettings] = useState({
    academyName: "IPS(T) Academy",
    tagline: "Be Technical Be Professional",
    contactEmail: "admin@ipstacademy.in",
    contactPhone: "",
    address: "",
    adminName: profile?.name || "",
    adminRole: profile?.roleTitle || "Administrator",
    referralRewardPoints: 20,
    referralRewardsEnabled: true,
    perPresentClassPoints: 2,
    weeklyAttendanceBonus: 5,
    monthlyAttendanceBonus: 10,
    autoNotifyRewards: true,
  });
  const [tiers, setTiers] = useState(DEFAULT_TIERS);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    fetchSettingsBundle().then((bundle) => {
      setSettings((prev) => ({
        ...prev,
        ...(bundle.general || {}),
        ...(bundle.rewards || {}),
        ...(bundle.attendanceRules || {}),
        adminName: profile?.name || prev.adminName,
        adminRole: profile?.roleTitle || prev.adminRole,
      }));
      if (Array.isArray(bundle?.conversion?.tiers)) {
        setTiers(bundle.conversion.tiers);
      }
    });
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const firstTier = tiers[0];
      const rupeesPerPoint =
        firstTier && firstTier.points > 0
          ? firstTier.amount / firstTier.points
          : 0.1;

      await Promise.all([
        saveSettingsDoc("general", {
          academyName: settings.academyName,
          tagline: settings.tagline,
          contactEmail: settings.contactEmail,
          contactPhone: settings.contactPhone,
          address: settings.address,
        }),
        saveSettingsDoc("rewards", {
          referralRewardPoints: Number(settings.referralRewardPoints) || 0,
          referralRewardsEnabled: settings.referralRewardsEnabled,
          autoNotifyRewards: settings.autoNotifyRewards,
        }),
        saveSettingsDoc("conversion", {
          tiers,
          rupeesPerPoint,
        }),
        saveAttendanceRules({
          perPresentClassPoints: Number(settings.perPresentClassPoints) || 0,
          weeklyAttendanceBonus: Number(settings.weeklyAttendanceBonus) || 0,
          monthlyAttendanceBonus:
            Number(settings.monthlyAttendanceBonus) || 0,
        }),
        user?.uid
          ? saveAdminProfileDoc(user.uid, {
              name: settings.adminName,
              roleTitle: settings.adminRole,
            })
          : Promise.resolve(),
      ]);

      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="System Settings"
        subtitle="Persist academy details, referral rules, attendance points, and conversion rates in Firestore."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Academy Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Academy Name"
              value={settings.academyName}
              onChange={(e) =>
                setSettings({ ...settings, academyName: e.target.value })
              }
            />
            <Input
              label="Tagline"
              value={settings.tagline}
              onChange={(e) =>
                setSettings({ ...settings, tagline: e.target.value })
              }
            />
          </div>
          <Input
            label="Campus Address"
            value={settings.address}
            onChange={(e) =>
              setSettings({ ...settings, address: e.target.value })
            }
          />
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Admin Profile & Contact Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Administrator Name"
              value={settings.adminName}
              onChange={(e) =>
                setSettings({ ...settings, adminName: e.target.value })
              }
            />
            <Input
              label="Admin Role"
              value={settings.adminRole}
              onChange={(e) =>
                setSettings({ ...settings, adminRole: e.target.value })
              }
            />
            <Input
              label="Academy Contact Email"
              type="email"
              value={settings.contactEmail}
              onChange={(e) =>
                setSettings({ ...settings, contactEmail: e.target.value })
              }
            />
            <Input
              label="Academy Contact Phone"
              value={settings.contactPhone}
              onChange={(e) =>
                setSettings({ ...settings, contactPhone: e.target.value })
              }
            />
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Reward & Referral Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <Input
              label="Referral Admission Reward Points"
              type="number"
              min="0"
              value={settings.referralRewardPoints}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  referralRewardPoints: Number(e.target.value) || 0,
                })
              }
            />
            <div className="space-y-2 pb-1">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.referralRewardsEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      referralRewardsEnabled: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>Enable referral reward program</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoNotifyRewards}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      autoNotifyRewards: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>Notify students on reward updates</span>
              </label>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Attendance Points Configuration
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Per Present Class"
              type="number"
              min="0"
              value={settings.perPresentClassPoints}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  perPresentClassPoints: Number(e.target.value) || 0,
                })
              }
            />
            <Input
              label="Weekly Attendance Bonus"
              type="number"
              min="0"
              value={settings.weeklyAttendanceBonus}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  weeklyAttendanceBonus: Number(e.target.value) || 0,
                })
              }
            />
            <Input
              label="Monthly Attendance Bonus"
              type="number"
              min="0"
              value={settings.monthlyAttendanceBonus}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  monthlyAttendanceBonus: Number(e.target.value) || 0,
                })
              }
            />
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Points Conversion Settings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {tiers.map((tier, idx) => (
              <div
                key={tier.id}
                className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
              >
                <p className="text-xs font-semibold text-slate-600">
                  {tier.label}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Points"
                    type="number"
                    value={tier.points}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, points: val } : item
                        )
                      );
                    }}
                  />
                  <Input
                    label="Value (₹)"
                    type="number"
                    value={tier.amount}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setTiers((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, amount: val } : item
                        )
                      );
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between gap-4">
          {savedNotice ? (
            <p className="text-xs font-medium text-emerald-700">
              Settings saved to Firestore.
            </p>
          ) : (
            <span />
          )}
          <Button type="submit" size="lg" disabled={saving}>
            {saving ? "Saving Settings..." : "Save Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}
