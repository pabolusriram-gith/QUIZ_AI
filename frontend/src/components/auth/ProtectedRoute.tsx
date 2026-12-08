"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("student" | "teacher" | "admin")[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, loading, currentUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [slowWakeup, setSlowWakeup] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowWakeup(false);
      return;
    }
    const timer = setTimeout(() => setSlowWakeup(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        const redirectParam = pathname && pathname !== "/login" ? `?redirect=${encodeURIComponent(pathname)}` : "";
        router.replace(`/login${redirectParam}`);
      } else if (allowedRoles && currentUser && !allowedRoles.includes(currentUser.role as any)) {
        toast.error("Unauthorized access. Redirecting...");
        router.replace("/dashboard");
      }
    }
  }, [isAuthenticated, loading, currentUser, allowedRoles, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-9 w-9 border-3 border-indigo-500 border-t-transparent shadow-lg shadow-indigo-500/20" />
          <p className="text-xs font-bold text-slate-500 dark:text-slate-300 tracking-wide font-sans">Checking authorization...</p>
          {slowWakeup && (
            <p className="text-[11px] text-slate-400 dark:text-slate-400 max-w-xs text-center font-medium">
              Waking up the backend server after inactivity — first connection may take ~45s.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || (allowedRoles && currentUser && !allowedRoles.includes(currentUser.role as any))) {
    return null;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
