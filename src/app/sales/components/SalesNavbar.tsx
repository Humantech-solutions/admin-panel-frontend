"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, User, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface SalesNavbarProps {
  onMobileMenuOpen: () => void;
}

export function SalesNavbar({ onMobileMenuOpen }: SalesNavbarProps) {
  const { logout, user } = useAuth();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const initials = (user?.name || user?.email || "S")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 bg-white border-b border-gray-100 flex items-center px-4 sm:px-6 justify-between sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuOpen}
          className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg text-[#11253e] hover:bg-[#11253e]/5 transition-colors"
          aria-label="Open menu"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <div className="hidden sm:flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#f99d1c] border border-orange-200 text-[11px] font-bold uppercase tracking-wider">
            Sales Portal
          </span>
          {user?.companyName && (
            <span className="text-xs font-semibold text-gray-500">{user.companyName}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen((p) => !p)}
            className="flex items-center gap-2.5 p-1.5 hover:bg-gray-50 rounded-xl transition-all duration-200"
          >
            <div className="text-right">
              <p className="text-[#11253e] font-semibold text-sm leading-tight">
                {user?.name || "Sales Rep"}
              </p>
              <p className="text-gray-400 text-[11px] leading-tight hidden sm:block">
                Sales Representative
              </p>
            </div>
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f99d1c] to-[#e08b17] flex items-center justify-center text-white text-xs font-bold shadow-sm">
                {initials}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100">
                <ChevronDown className={`w-2.5 h-2.5 text-[#11253e] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
              </div>
            </div>
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50">
              <div className="px-5 py-2.5 border-b border-gray-50 mb-1">
                <p className="text-sm font-bold text-[#11253e] truncate">{user?.name || "Sales Representative"}</p>
                <p className="text-[11px] text-gray-400 font-medium truncate">{user?.email}</p>
              </div>
              <div className="px-2 space-y-0.5">
                <Link
                  href="/sales/profile"
                  onClick={() => setOpen(false)}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  My Profile
                </Link>
                <div className="h-px bg-gray-50 my-1.5 mx-3" />
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
