"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Building2,
  Shield,
  Calendar,
  KeyRound,
  Save,
  Loader2,
  ArrowLeft,
  Phone,
  Briefcase,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { userApi, formatDateTime } from "@/lib/salesApi";

export default function SalesProfilePage() {
  const { user, refreshProfile, updateUserLocal } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setDepartment(user.department || "");
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    setSavingProfile(true);
    try {
      const { ok, data } = await userApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        department: department.trim(),
      });
      if (ok && data.success) {
        updateUserLocal({
          name: data.user?.name || name.trim(),
          phone: data.user?.phone ?? phone.trim(),
          department: data.user?.department ?? department.trim(),
        });
        toast.success("Profile updated successfully.");
      } else {
        toast.error(data.message || "Failed to update profile.");
      }
    } catch {
      toast.error("Network error updating profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const { ok, data } = await userApi.changeOwnPassword(newPassword);
      if (ok && data.success) {
        toast.success("Password changed successfully.");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(data.message || "Failed to change password.");
      }
    } catch {
      toast.error("Network error changing password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const initials = (user?.name || user?.email || "S")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const inputClass =
    "w-full px-4 py-2.5 bg-gray-50/80 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] placeholder-gray-400 focus:outline-none focus:border-[#f99d1c] focus:bg-white focus:ring-2 focus:ring-[#f99d1c]/15 transition-all";
  const labelClass = "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5";

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/sales/dashboard"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-[#11253e] font-bold text-sm transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Dashboard
        </Link>
      </div>

      {/* Hero Profile Card */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="h-36 bg-gradient-to-br from-[#11253e] via-[#163152] to-[#1a3d66] relative">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#f99d1c]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-12 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        </div>

        <div className="px-6 sm:px-10 pb-8 relative">
          {/* Floating Avatar */}
          <div className="absolute -top-14 left-6 sm:left-10">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-[#f99d1c] to-[#e08b17] border-4 border-white flex items-center justify-center text-white text-3xl font-extrabold shadow-lg">
              {initials}
            </div>
          </div>

          {/* Identity & Status Row (sits cleanly below banner) */}
          <div className="pt-16 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#11253e] tracking-tight">
                {user?.name || "Sales Representative"}
              </h1>
              <p className="text-xs font-bold text-[#f99d1c] uppercase tracking-wider mt-1">
                Sales Representative
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user?.companyName && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold">
                  <Building2 size={14} className="text-[#11253e]" />
                  {user.companyName}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                  user?.mfaEnabled
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                <Shield size={14} />
                {user?.mfaEnabled ? "2FA Enabled" : "2FA Setup Pending"}
              </span>
            </div>
          </div>

          {/* Account Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-7 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gray-50/70 border border-gray-100">
              <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600 shrink-0">
                <Mail size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Work Email</p>
                <p className="text-sm font-bold text-[#11253e] truncate mt-0.5">{user?.email || "—"}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gray-50/70 border border-gray-100">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 shrink-0">
                <Phone size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Phone</p>
                <p className="text-sm font-bold text-[#11253e] truncate mt-0.5">{user?.phone || "Not set"}</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-gray-50/70 border border-gray-100">
              <div className="p-2.5 rounded-xl bg-orange-50 text-[#f99d1c] shrink-0">
                <Calendar size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Joined Date</p>
                <p className="text-sm font-bold text-[#11253e] truncate mt-0.5">{formatDateTime(user?.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Forms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Details */}
        <form onSubmit={handleSaveProfile} className="bg-white border border-gray-100 rounded-3xl shadow-sm p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="p-2.5 rounded-xl bg-orange-50 text-[#f99d1c]">
                <User size={18} />
              </div>
              <div>
                <h2 className="font-bold text-[#11253e] text-base">Personal Details</h2>
                <p className="text-xs text-gray-400">Update your display name and contact info</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <div className="relative">
                  <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 000 0000"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Department</label>
                <div className="relative">
                  <Briefcase size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Enterprise Sales"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-bold shadow-md shadow-[#f99d1c]/20 transition-all disabled:opacity-60"
            >
              {savingProfile ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              Save Profile
            </button>
          </div>
        </form>

        {/* Security / Change Password */}
        <form onSubmit={handleChangePassword} className="bg-white border border-gray-100 rounded-3xl shadow-sm p-6 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
              <div className="p-2.5 rounded-xl bg-slate-100 text-[#11253e]">
                <KeyRound size={18} />
              </div>
              <div>
                <h2 className="font-bold text-[#11253e] text-base">Account Security</h2>
                <p className="text-xs text-gray-400">Set a strong password (minimum 6 characters)</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>New Password</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    minLength={6}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#11253e]"
                    aria-label="Toggle password visibility"
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className={labelClass}>Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    minLength={6}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#11253e]"
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-xs text-emerald-800">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                <span>Two-factor authentication protects your account on every sign-in.</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#11253e] hover:bg-[#1a385c] text-white text-sm font-bold shadow-md shadow-[#11253e]/15 transition-all disabled:opacity-60"
            >
              {savingPassword ? <Loader2 size={15} className="animate-spin" /> : <KeyRound size={15} />}
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
