"use client";

import Link from "next/link";
import { Menu, Bell, Search } from "lucide-react";
import { useState } from "react";
import Avatar from "@/components/common/Avatar";
import { INITIAL_ADMIN_SETTINGS, RECENT_ACTIVITIES } from "@/lib/mockData";

export default function Header({ onOpenMobileMenu }) {
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link
          href="/students"
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500 hover:border-violet-300 transition-colors w-64"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span>Quick jump to students...</span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-violet-600" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-40">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">
                  Recent Activity Alerts
                </p>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-violet-600 hover:underline cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {RECENT_ACTIVITIES.map((item) => (
                  <div key={item.id} className="text-xs">
                    <p className="font-medium text-slate-800">{item.title}</p>
                    <p className="text-slate-500 mt-0.5">{item.detail}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.time}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <Link
          href="/profile"
          className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <Avatar name={INITIAL_ADMIN_SETTINGS.adminName} size="sm" />
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-slate-900 leading-tight">
              {INITIAL_ADMIN_SETTINGS.adminName}
            </p>
            <p className="text-[11px] text-slate-500 leading-tight">
              {INITIAL_ADMIN_SETTINGS.adminRole}
            </p>
          </div>
        </Link>
      </div>
    </header>
  );
}
