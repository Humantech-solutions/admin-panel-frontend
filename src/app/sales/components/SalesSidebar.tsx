"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  X,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const SALES_NAV_ITEMS = [
  { label: "Dashboard", href: "/sales/dashboard", icon: LayoutDashboard },
  { label: "My Leads", href: "/sales/leads", icon: Users, exact: true },
];

interface SalesSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export function SalesSidebar({ isOpen, onToggle, isMobileOpen, onMobileClose }: SalesSidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const companyName = user?.companyName || "SahajCRM";

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div
        className={`flex items-center border-b border-white/10 transition-all duration-300 ${
          isOpen || mobile ? "px-5 py-5 gap-3 justify-between" : "px-3 py-5 justify-center"
        }`}
      >
        {(isOpen || mobile) && (
          <div className="flex-1 flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#f99d1c] flex items-center justify-center text-white font-bold shadow-lg shadow-[#f99d1c]/20 shrink-0">
              <TrendingUp size={18} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-white font-bold text-sm leading-tight tracking-tight truncate">
                {companyName}
              </span>
              <span className="text-[#f99d1c] text-[10px] font-bold uppercase tracking-wider leading-tight">
                Sales Workspace
              </span>
            </div>
          </div>
        )}
        {!mobile && (
          <button
            onClick={onToggle}
            className={`w-8 h-8 rounded-lg bg-white/10 hover:bg-[#f99d1c]/20 flex items-center justify-center text-white/70 hover:text-[#f99d1c] transition-all duration-200 shrink-0 ${
              !isOpen ? "rotate-180" : ""
            }`}
            title={isOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* Nav label */}
      {(isOpen || mobile) && (
        <p className="text-white/30 text-[10px] font-semibold tracking-[0.15em] uppercase px-5 mt-5 mb-2">
          Sales Menu
        </p>
      )}

      {/* Navigation items */}
      <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
        {SALES_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const cleanPath = pathname.replace(/\/$/, "");
          const isActive = item.exact
            ? cleanPath === item.href || (cleanPath.startsWith("/sales/leads/") && cleanPath !== "/sales/leads/new")
            : cleanPath === item.href || (item.href !== "/sales/dashboard" && cleanPath.startsWith(item.href + "/"));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={mobile ? onMobileClose : undefined}
              className={`flex items-center gap-3 rounded-xl transition-all duration-200 group relative ${
                isOpen || mobile ? "px-3.5 py-2.5" : "px-2 py-2.5 justify-center"
              } ${
                isActive
                  ? "bg-[#f99d1c] text-white shadow-md shadow-[#f99d1c]/25"
                  : "text-white/65 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={19} className={`shrink-0 transition-transform duration-200 ${isActive ? "text-white scale-105" : "group-hover:scale-105"}`} />
              {(isOpen || mobile) && (
                <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
              )}
              {!isOpen && !mobile && (
                <span className="absolute left-full ml-2 px-2.5 py-1.5 bg-[#11253e] border border-white/10 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-lg">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom badge */}
      {(isOpen || mobile) && (
        <div className="p-4 border-t border-white/10">
          <div className="bg-white/5 rounded-xl px-3 py-2.5">
            <p className="text-white/80 text-xs font-semibold truncate">{user?.name || "Sales Representative"}</p>
            <p className="text-white/40 text-[10px] truncate">{user?.email}</p>
          </div>
          <p className="text-white/20 text-[10px] text-center mt-2">SahajCRM Sales Portal</p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col h-screen bg-[#11253e] border-r border-white/10 sticky top-0 transition-all duration-300 ease-in-out overflow-hidden shrink-0 ${
          isOpen ? "w-64" : "w-16"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onMobileClose} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-[#11253e] flex flex-col shadow-xl z-50">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#f99d1c] flex items-center justify-center text-white font-bold">
                  <TrendingUp size={16} />
                </div>
                <span className="text-white font-bold text-sm truncate">{companyName}</span>
              </div>
              <button onClick={onMobileClose} className="text-white/60 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            <SidebarContent mobile />
          </aside>
        </div>
      )}
    </>
  );
}
