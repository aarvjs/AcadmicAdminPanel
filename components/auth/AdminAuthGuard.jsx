"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { subscribeToAdminAuth } from "@/lib/services/authService";

const AdminAuthContext = createContext({
  loading: true,
  user: null,
  profile: null,
  isAdmin: false,
});

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}

export default function AdminAuthGuard({ children }) {
  const router = useRouter();
  const [state, setState] = useState({
    loading: true,
    user: null,
    profile: null,
    isAdmin: false,
  });

  useEffect(() => {
    const unsubscribe = subscribeToAdminAuth((nextState) => {
      setState(nextState);
      if (!nextState.loading && !nextState.isAdmin) {
        router.replace("/login");
      }
    });
    return () => unsubscribe();
  }, [router]);

  if (state.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  if (!state.isAdmin) {
    return null;
  }

  return (
    <AdminAuthContext.Provider value={state}>
      {children}
    </AdminAuthContext.Provider>
  );
}
