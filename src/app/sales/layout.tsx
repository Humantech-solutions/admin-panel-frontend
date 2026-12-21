"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { SalesSidebar } from "./components/SalesSidebar";
import { SalesNavbar } from "./components/SalesNavbar";

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { isAuthenticated, authLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      const stored = sessionStorage.getItem("adminAuth");
      if (stored !== "true") {
        router.replace("/login");
        return;
      }
    }
    if (user && user.role && user.role !== "company_sales") {
      if (["superadmin", "super_user", "super_editor", "super_viewer"].includes(user.role)) {
        router.replace("/organization/companies");
      } else if (user.companySlug) {
        router.replace(`/${user.companySlug}/dashboard`);
      } else {
        router.replace("/admin/dashboard");
      }
    }
  }, [isAuthenticated, authLoading, user, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-3">
        <Loader2 className="w-8 h-8 text-[#f99d1c] animate-spin" />
        <p className="text-sm font-medium text-gray-500">Loading your Sales workspace…</p>
      </div>
    );
  }

  if (!isAuthenticated || (user?.role && user.role !== "company_sales")) {
    return null;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <SalesSidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((p) => !p)}
        isMobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        <SalesNavbar onMobileMenuOpen={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 text-black">
          {children}
        </main>
      </div>
    </div>
  );
}
