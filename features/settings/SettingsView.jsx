"use client";

import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  INITIAL_ADMIN_SETTINGS,
  POINTS_CONVERSION_TIERS,
} from "@/lib/mockData";

export default function SettingsView() {
  const [settings, setSettings] = useState(INITIAL_ADMIN_SETTINGS);
  const [tiers, setTiers] = useState(POINTS_CONVERSION_TIERS);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="System Settings"
        subtitle="Manage academy details, administrator profile, referral rules, attendance points, and conversion settings."
      />

      <form onSubmit={handleSave} className="space-y-6">
        {/* Academy Information */}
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

        {/* Admin Profile & Contact Info */}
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

        {/* Reward & Referral Configuration */}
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

        {/* Attendance Points Configuration */}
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

        {/* Points Conversion Settings */}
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
            <p className="text-xs font-medium text-violet-700">
              UI configuration updated for the current session. Connect backend settings API to persist changes.
            </p>
          ) : (
            <span />
          )}
          <Button type="submit" size="lg">
            Apply Settings Preview
          </Button>
        </div>
      </form>
    </div>
  );
}
