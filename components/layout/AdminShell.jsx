"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Header from "./Header";
import MobileNavigation from "./MobileNavigation";
import Modal from "@/components/common/Modal";
import Button from "@/components/common/Button";
import AdminAuthGuard from "@/components/auth/AdminAuthGuard";
import { logoutAdmin } from "@/lib/services/authService";

export default function AdminShell({ children }) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleConfirmLogout = async () => {
    setLogoutModalOpen(false);
    await logoutAdmin();
    router.replace("/login");
  };

  return (
    <AdminAuthGuard>
      <div className="min-h-screen flex bg-slate-50 text-slate-900">
        <Suspense
          fallback={
            <div className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0" />
          }
        >
          <Sidebar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((prev) => !prev)}
            onLogout={() => setLogoutModalOpen(true)}
          />
        </Suspense>

        <Suspense fallback={null}>
          <MobileNavigation
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            onLogout={() => setLogoutModalOpen(true)}
          />
        </Suspense>

        <div className="flex-1 flex flex-col min-w-0">
          <Header onOpenMobileMenu={() => setMobileOpen(true)} />
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            <Suspense
              fallback={
                <div className="space-y-4">
                  <div className="h-10 w-64 bg-slate-200/70 rounded-lg animate-pulse" />
                  <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
                </div>
              }
            >
              {children}
            </Suspense>
          </main>
        </div>

        <Modal
          open={logoutModalOpen}
          onClose={() => setLogoutModalOpen(false)}
          title="Sign Out of Admin Panel"
          description="You will be redirected to the administrator login screen."
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setLogoutModalOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={handleConfirmLogout}>
                Logout
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            Are you sure you want to end your current session?
          </p>
        </Modal>
      </div>
    </AdminAuthGuard>
  );
}
