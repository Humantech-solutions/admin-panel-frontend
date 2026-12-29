"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Users,
  UserPlus,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  KeyRound,
  Mail,
  Trash2,
  Power,
  Eye,
  X,
  Search,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  userApi,
  SalesTeamMember,
  formatDate,
  formatCurrency,
} from "@/lib/salesApi";
import { AccountStatusBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";
import { useCompanies } from "@/lib/useCompanies";

function SalesTeamContent() {
  const { user } = useAuth();
  const { companies } = useCompanies();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get("company") || "";

  const isSuper = ["superadmin", "super_user"].includes(user?.role || "");
  const isAdmin = ["superadmin", "super_user", "company_admin"].includes(user?.role || "");

  const [team, setTeam] = useState<SalesTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(urlCompany);

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState<SalesTeamMember | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", department: "", companyId: "" });
  const [saving, setSaving] = useState(false);

  // Reset password modal
  const [passwordTarget, setPasswordTarget] = useState<SalesTeamMember | null>(null);
  const [resetMode, setResetMode] = useState<"link" | "manual">("link");
  const [manualPassword, setManualPassword] = useState("");
  const [sendNotification, setSendNotification] = useState(true);

  // Toggle status / Delete confirm
  const [statusTarget, setStatusTarget] = useState<SalesTeamMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalesTeamMember | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const effectiveCompany = selectedCompany || urlCompany || undefined;

  const fetchTeam = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const { ok, data } = await salesApi.getSalesTeam({ companyId: effectiveCompany });
      if (ok && data.success) {
        setTeam(data.team || []);
      } else {
        toast.error(data.message || "Failed to load Sales team.");
      }
    } catch {
      toast.error("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, [effectiveCompany, isAdmin]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-16 bg-red-50 border border-red-200 rounded-3xl p-8 text-center">
        <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-red-800">Admin Access Required</h2>
        <p className="text-sm text-red-600 mt-1">Only administrators can manage Sales team accounts.</p>
      </div>
    );
  }

  const openAdd = () => {
    setEditTarget(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      department: "Sales",
      companyId: selectedCompany || companies[0]?._id || "",
    });
    setShowModal(true);
  };

  const openEdit = (m: SalesTeamMember) => {
    setEditTarget(m);
    setForm({
      name: m.name,
      email: m.email,
      phone: m.phone || "",
      department: m.department || "",
      companyId: m.companyId || "",
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Full name and work email are required.");
      return;
    }
    setSaving(true);
    try {
      if (editTarget) {
        const { ok, data } = await userApi.updateUser(editTarget._id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          department: form.department.trim(),
          role: "company_sales",
        });
        if (ok && data.success) {
          toast.success("Sales employee updated.");
          setShowModal(false);
          fetchTeam();
        } else {
          toast.error(data.message || "Update failed.");
        }
      } else {
        if (isSuper && !form.companyId) {
          toast.error("Please select a company for this Sales employee.");
          setSaving(false);
          return;
        }
        const { ok, data } = await userApi.createUser({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          department: form.department.trim(),
          role: "company_sales",
          companyId: isSuper ? form.companyId : undefined,
        });
        if (ok && data.success) {
          toast.success(`Invitation email sent to ${form.email.trim()}!`);
          setShowModal(false);
          fetchTeam();
        } else {
          toast.error(data.message || "Failed to onboard Sales employee.");
        }
      }
    } catch {
      toast.error("Network error saving employee.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === "inactive" ? "active" : "inactive";
    setActionBusy(true);
    try {
      const { ok, data } = await userApi.updateUser(statusTarget._id, { status: nextStatus });
      if (ok && data.success) {
        toast.success(`${statusTarget.name} marked as ${nextStatus}.`);
        setStatusTarget(null);
        fetchTeam();
      } else {
        toast.error(data.message || "Failed to update account status.");
      }
    } catch {
      toast.error("Network error.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setActionBusy(true);
    try {
      const payload =
        resetMode === "link"
          ? { generateAndSend: true }
          : { newPassword: manualPassword, sendNotification };
      const { ok, data } = await userApi.resetPassword(passwordTarget._id, payload);
      if (ok && data.success) {
        toast.success(data.message || "Password reset successfully.");
        setPasswordTarget(null);
        setManualPassword("");
      } else {
        toast.error(data.message || "Failed to reset password.");
      }
    } catch {
      toast.error("Network error.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResendInvite = async (m: SalesTeamMember) => {
    try {
      const { ok, data } = await userApi.resendInvite(m._id);
      if (ok && data.success) toast.success(data.message || `Invitation resent to ${m.email}.`);
      else toast.error(data.message || "Failed to resend invitation.");
    } catch {
      toast.error("Network error resending invite.");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionBusy(true);
    try {
      const { ok, data } = await userApi.deleteUser(deleteTarget._id);
      if (ok && data.success) {
        toast.success(`${deleteTarget.name} removed.`);
        setDeleteTarget(null);
        fetchTeam();
      } else {
        toast.error(data.message || "Failed to remove account.");
      }
    } catch {
      toast.error("Network error.");
    } finally {
      setActionBusy(false);
    }
  };

  const filtered = team.filter((m) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  const totalLeads = team.reduce((s, m) => s + m.totalLeads, 0);
  const totalConverted = team.reduce((s, m) => s + m.convertedLeads, 0);
  const activeCount = team.filter((m) => m.status === "active").length;

  const companyQuery = effectiveCompany ? `?company=${encodeURIComponent(effectiveCompany)}` : "";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Sales Team Management</h1>
          <p className="text-gray-500 text-sm mt-1">
            Create, invite, activate/deactivate, and monitor all registered Sales employees.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchTeam}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm font-semibold rounded-xl"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-md shadow-[#f99d1c]/25 transition-all active:scale-95"
          >
            <UserPlus size={17} /> Add Sales Employee
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Sales Users", value: team.length, icon: Users, cls: "bg-blue-50 text-blue-600" },
          { label: "Active Accounts", value: activeCount, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Total Team Leads", value: totalLeads, icon: TrendingUp, cls: "bg-orange-50 text-[#f99d1c]" },
          { label: "Converted Leads", value: totalConverted, icon: CheckCircle2, cls: "bg-purple-50 text-purple-600" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-gray-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
              <div className={`p-3 rounded-xl ${card.cls}`}><Icon size={20} /></div>
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{card.label}</p>
                <p className="text-2xl font-extrabold text-[#11253e] mt-0.5">{card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Sales employee by name or email…"
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
          />
        </div>
        {isSuper && companies.length > 0 && (
          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-[#11253e]"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1000px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Employee Name</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Email Address</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Total Leads</th>
                <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Converted</th>
                <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Pending</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Created Date</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={9} className="px-6 py-14 text-center"><Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto" /></td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <Users size={36} className="mx-auto text-gray-200 mb-3" />
                    <p className="text-gray-600 font-semibold text-sm">No Sales employees yet</p>
                    <p className="text-gray-400 text-xs mt-1">Click &ldquo;Add Sales Employee&rdquo; to invite your first sales rep.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f99d1c] to-[#e08b17] flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {m.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#11253e]">{m.name}</p>
                          <p className="text-[11px] text-gray-400">{formatCurrency(m.estimatedDealValue)} pipeline</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{m.email}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                        Sales
                      </span>
                    </td>
                    <td className="px-5 py-4"><AccountStatusBadge status={m.status} /></td>
                    <td className="px-4 py-4 text-center font-bold text-sm text-[#11253e]">{m.totalLeads}</td>
                    <td className="px-4 py-4 text-center font-bold text-sm text-emerald-700">{m.convertedLeads}</td>
                    <td className="px-4 py-4 text-center font-bold text-sm text-amber-700">{m.pendingLeads}</td>
                    <td className="px-5 py-4 text-xs text-gray-500">{formatDate(m.createdAt)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/admin/dashboard/sales-performance${companyQuery ? `${companyQuery}&` : "?"}employeeId=${m._id}`}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="View Performance Report"
                        >
                          <Eye size={15} />
                        </Link>
                        <button
                          onClick={() => openEdit(m)}
                          className="p-2 text-gray-400 hover:text-[#11253e] hover:bg-gray-100 rounded-lg transition-all"
                          title="Edit Details"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => { setPasswordTarget(m); setResetMode("link"); setManualPassword(""); }}
                          className="p-2 text-gray-400 hover:text-[#f99d1c] hover:bg-[#f99d1c]/10 rounded-lg transition-all"
                          title="Reset Password / Send Setup Link"
                        >
                          <KeyRound size={15} />
                        </button>
                        {m.status === "pending" && (
                          <button
                            onClick={() => handleResendInvite(m)}
                            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                            title="Resend Invitation Email"
                          >
                            <Mail size={15} />
                          </button>
                        )}
                        <button
                          onClick={() => setStatusTarget(m)}
                          className={`p-2 rounded-lg transition-all ${
                            m.status === "inactive"
                              ? "text-emerald-600 hover:bg-emerald-50"
                              : "text-amber-600 hover:bg-amber-50"
                          }`}
                          title={m.status === "inactive" ? "Activate Account" : "Deactivate Account"}
                        >
                          <Power size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(m)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Account"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#11253e]">
                  {editTarget ? "Edit Sales Employee" : "Onboard Sales Employee"}
                </h2>
                {!editTarget && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    Sends a temporary password &amp; secure 72h setup link by email.
                  </p>
                )}
              </div>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-[#11253e]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {!editTarget && isSuper && (
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Company *</label>
                  <select
                    required
                    value={form.companyId}
                    onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e]"
                  >
                    <option value="">Select company…</option>
                    {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Rohan Verma"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] focus:border-[#f99d1c] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Work Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="e.g., rohan@company.com"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] focus:border-[#f99d1c] outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] outline-none focus:border-[#f99d1c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Department</label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] outline-none focus:border-[#f99d1c]"
                  />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200 text-xs text-orange-800">
                <strong>Access Role:</strong> Sales — Can create and manage leads and track sales activities.
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {saving ? <Loader2 size={15} className="animate-spin" /> : null}
                  {editTarget ? "Save Changes" : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {passwordTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11253e]">Reset Password</h2>
              <button onClick={() => setPasswordTarget(null)} className="text-gray-400 hover:text-[#11253e]"><X size={20} /></button>
            </div>
            <form onSubmit={handleResetPassword} className="p-6 space-y-4">
              <p className="text-sm text-gray-600">
                Reset credentials for <strong className="text-[#11253e]">{passwordTarget.name}</strong> ({passwordTarget.email}).
              </p>
              <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setResetMode("link")}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${resetMode === "link" ? "bg-white text-[#11253e] shadow-sm" : "text-gray-500"}`}
                >
                  Email Reset Link
                </button>
                <button
                  type="button"
                  onClick={() => setResetMode("manual")}
                  className={`py-2 rounded-lg text-xs font-bold transition-all ${resetMode === "manual" ? "bg-white text-[#11253e] shadow-sm" : "text-gray-500"}`}
                >
                  Set Manually
                </button>
              </div>
              {resetMode === "link" ? (
                <p className="text-xs text-gray-500 bg-blue-50 border border-blue-200 rounded-xl p-3">
                  Generates a new random temporary password and emails a secure 72-hour password setup link directly to {passwordTarget.email}.
                </p>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={manualPassword}
                    onChange={(e) => setManualPassword(e.target.value)}
                    placeholder="Enter new password (min 6 chars)"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] outline-none focus:border-[#f99d1c]"
                  />
                  <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendNotification}
                      onChange={(e) => setSendNotification(e.target.checked)}
                      className="accent-[#f99d1c]"
                    />
                    Notify employee via email
                  </label>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setPasswordTarget(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">Cancel</button>
                <button
                  type="submit"
                  disabled={actionBusy || (resetMode === "manual" && manualPassword.length < 6)}
                  className="flex-1 py-2.5 bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold rounded-xl text-sm disabled:opacity-60"
                >
                  {actionBusy ? "Processing…" : resetMode === "link" ? "Generate & Email" : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirm Modal */}
      {statusTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${statusTarget.status === "inactive" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
              <Power size={26} />
            </div>
            <h3 className="text-lg font-bold text-[#11253e]">
              {statusTarget.status === "inactive" ? "Activate Account" : "Deactivate Account"}
            </h3>
            <p className="text-sm text-gray-500 mt-2">
              Are you sure you want to {statusTarget.status === "inactive" ? "activate" : "deactivate"}{" "}
              <strong className="text-[#11253e]">{statusTarget.name}</strong>?
              {statusTarget.status !== "inactive" && " They will immediately lose access until reactivated."}
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setStatusTarget(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">Cancel</button>
              <button
                onClick={handleToggleStatus}
                disabled={actionBusy}
                className={`flex-1 py-2.5 text-white font-bold rounded-xl text-sm ${statusTarget.status === "inactive" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-amber-600 hover:bg-amber-700"}`}
              >
                {actionBusy ? "Saving…" : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl">
            <div className="w-14 h-14 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <AlertTriangle size={26} />
            </div>
            <h3 className="text-lg font-bold text-[#11253e]">Delete Sales Account</h3>
            <p className="text-sm text-gray-500 mt-2">
              Remove <strong className="text-[#11253e]">{deleteTarget.name}</strong> permanently? Consider deactivating instead to preserve account audit logs.
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">Cancel</button>
              <button onClick={handleDelete} disabled={actionBusy} className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl text-sm">
                {actionBusy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SalesTeamPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#f99d1c]" size={28} /></div>}>
      <SalesTeamContent />
    </Suspense>
  );
}
