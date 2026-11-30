"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Settings,
  Mail,
  ShieldCheck,
  Lock,
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Inbox,
  Building2,
  Phone,
  RefreshCw,
  Info,
  Send,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { API_BASE_URL } from "@/config/api";

function authHeaders() {
  const token = typeof window !== "undefined" ? sessionStorage.getItem("adminToken") : "";
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

interface CrmLeadItem {
  _id: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
  source?: string;
  status?: string;
  createdAt: string;
}

export default function OrganizationSettingsPage() {
  const { user } = useAuth();
  const router = useRouter();

  // Role checks: Only Super Admin and Super User can edit
  const isAdmin = user?.role === "superadmin" || user?.role === "super_user";

  useEffect(() => {
    if (user && !["superadmin", "super_user", "super_editor", "super_viewer"].includes(user.role || "")) {
      const targetSlug = (user as any).companySlug;
      if (targetSlug) {
        router.replace(`/admin/dashboard?company=${targetSlug}`);
      } else {
        router.replace("/admin/dashboard");
      }
    }
  }, [user, router]);

  // Lead Delivery Email States
  const [leadDeliveryEmails, setLeadDeliveryEmails] = useState("");
  const [notificationSubject, setNotificationSubject] = useState("[SahajCRM] New CRM Product Enquiry Received");
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [sendProspectConfirmation, setSendProspectConfirmation] = useState(true);
  const [lastUpdatedBy, setLastUpdatedBy] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState("");

  // Leads list
  const [leads, setLeads] = useState<CrmLeadItem[]>([]);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Fetch CRM Settings
  const fetchSettings = async () => {
    try {
      setLoadingSettings(true);
      const res = await fetch(`${API_BASE_URL}/api/crm-leads/settings`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success && data.settings) {
        setLeadDeliveryEmails(data.settings.leadDeliveryEmails || "");
        if (data.settings.notificationSubject) setNotificationSubject(data.settings.notificationSubject);
        if (data.settings.sendEmailNotification !== undefined) setSendEmailNotification(data.settings.sendEmailNotification);
        if (data.settings.sendProspectConfirmation !== undefined) setSendProspectConfirmation(data.settings.sendProspectConfirmation);
        if (data.settings.updatedBy) setLastUpdatedBy(data.settings.updatedBy);
        if (data.settings.updatedAt) setLastUpdatedAt(data.settings.updatedAt);
      }
    } catch (err: any) {
      console.error("Failed to load CRM settings:", err);
    } finally {
      setLoadingSettings(false);
    }
  };

  // Fetch CRM Leads
  const fetchLeads = async () => {
    try {
      setLoadingLeads(true);
      const res = await fetch(`${API_BASE_URL}/api/crm-leads`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.leads)) {
        setLeads(data.leads);
      }
    } catch (err: any) {
      console.error("Failed to load CRM leads:", err);
    } finally {
      setLoadingLeads(false);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchLeads();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setErrorMsg("Access Denied: Only Super Admin and Super User can change lead delivery recipients.");
      return;
    }
    if (!leadDeliveryEmails.trim()) {
      setErrorMsg("Lead delivery recipient email is mandatory.");
      return;
    }

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const payload = {
        leadDeliveryEmails: leadDeliveryEmails.trim(),
        notificationSubject: notificationSubject.trim(),
        sendEmailNotification,
        sendProspectConfirmation,
      };

      const res = await fetch(`${API_BASE_URL}/api/crm-leads/settings`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg(data.message || "CRM product lead delivery settings saved successfully!");
        if (data.settings) {
          setLastUpdatedBy(data.settings.updatedBy || "");
          setLastUpdatedAt(data.settings.updatedAt || "");
        }
        setTimeout(() => setSuccessMsg(""), 5000);
      } else {
        setErrorMsg(data.message || "Failed to update settings.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-16">
      {/* Top Banner */}
      <div className="bg-gradient-to-br from-[#11253e] via-[#1a3d66] to-[#030213] rounded-3xl p-8 sm:p-10 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 bg-[#f99d1c]/20 text-[#f99d1c] border border-[#f99d1c]/30 text-xs font-bold uppercase tracking-widest rounded-xl">
                Super Admin Cockpit
              </span>
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-500/20 text-emerald-300 text-xs font-bold rounded-xl border border-emerald-500/30">
                  <ShieldCheck size={14} />
                  Authorized to Edit
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-500/20 text-slate-300 text-xs font-bold rounded-xl border border-slate-500/30">
                  <Lock size={14} />
                  View Only
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">
              CRM Product & Lead Delivery Settings
            </h1>
            <p className="text-white/80 text-sm sm:text-base max-w-2xl leading-relaxed">
              Control to whom incoming leads and inquiries for <strong>SahajCRM</strong> as a product are delivered. Inquiries from the CRM landing page and product enquiry forms are routed automatically to these configured recipients.
            </p>
          </div>

          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/10 shadow-inner">
            <Settings size={32} className="text-[#f99d1c]" />
          </div>
        </div>

        <div className="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none" />
      </div>

      {/* Main Settings Card */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#f99d1c] flex items-center justify-center shrink-0 shadow-sm border border-orange-100/60">
              <Mail size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-black text-[#11253e] tracking-tight">
                  CRM Product Lead Notification Delivery
                </h2>
                {isAdmin ? (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    <ShieldCheck size={12} />
                    Super Admin & Super User Exclusive
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-500 border border-slate-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                    <Lock size={12} />
                    View Only
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Configure the destination email addresses that receive all new prospect leads for the SahajCRM platform.
              </p>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="mt-6 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60 flex items-start gap-3">
          <Info size={18} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">How Lead Delivery Works:</span> When a prospect fills the <strong>Enquiry Form</strong> on the SahajCRM product landing page with their Name, Company, Email ID, and Phone Number, the system instantly sends an email alert containing all details to the email address(es) configured below. You can specify multiple recipient emails separated by commas (e.g. <code className="bg-amber-100/90 px-1.5 py-0.5 rounded font-mono text-[11px]">pravat@hutechsolutions.com, sales@hutechsolutions.com</code>).
          </div>
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSaveSettings} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Recipient Emails */}
            <div className="md:col-span-2 bg-slate-50/80 border border-slate-200/70 p-5 rounded-2xl">
              <label className="text-xs font-black text-[#11253e] uppercase tracking-wider flex items-center justify-between mb-2">
                <span>Deliver CRM Product Leads To <span className="text-red-500">*</span></span>
                <span className="text-[10px] font-bold text-orange-600 bg-orange-100/80 px-2 py-0.5 rounded-md">
                  Active Recipient
                </span>
              </label>
              <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                Enter the email address (or comma-separated addresses) that will receive notifications when a new lead submits an enquiry for SahajCRM.
              </p>
              <input
                type="text"
                value={leadDeliveryEmails}
                onChange={(e) => setLeadDeliveryEmails(e.target.value)}
                disabled={!isAdmin || saving || loadingSettings}
                placeholder="e.g. pravat@hutechsolutions.com, sales@hutechsolutions.com"
                required
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-[#11253e] placeholder:text-slate-400 focus:outline-none focus:border-[#f99d1c] focus:ring-1 focus:ring-[#f99d1c] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
              />
              {lastUpdatedAt && (
                <p className="text-[11px] text-slate-400 mt-2">
                  Last updated by <span className="font-semibold text-slate-600">{lastUpdatedBy || "admin"}</span> on {new Date(lastUpdatedAt).toLocaleString()}
                </p>
              )}
            </div>

            {/* Notification Subject */}
            <div className="bg-slate-50/80 border border-slate-200/70 p-5 rounded-2xl">
              <label className="text-xs font-black text-[#11253e] uppercase tracking-wider block mb-2">
                Email Notification Subject
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Subject prefix used in the email notification sent to your team.
              </p>
              <input
                type="text"
                value={notificationSubject}
                onChange={(e) => setNotificationSubject(e.target.value)}
                disabled={!isAdmin || saving || loadingSettings}
                placeholder="[SahajCRM] New CRM Product Enquiry Received"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-[#11253e] placeholder:text-slate-400 focus:outline-none focus:border-[#f99d1c] focus:ring-1 focus:ring-[#f99d1c] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
              />
            </div>

            {/* Toggles */}
            <div className="bg-slate-50/80 border border-slate-200/70 p-5 rounded-2xl flex flex-col justify-center space-y-4">
              <label className="flex items-center gap-3 cursor-pointer text-xs font-bold text-slate-700 hover:text-[#11253e] transition-colors select-none">
                <input
                  type="checkbox"
                  checked={sendEmailNotification}
                  onChange={(e) => setSendEmailNotification(e.target.checked)}
                  disabled={!isAdmin || saving || loadingSettings}
                  className="w-4 h-4 rounded text-[#f99d1c] focus:ring-[#f99d1c] border-slate-300 disabled:cursor-not-allowed"
                />
                <span>Send instant email notification to recipient when new lead arrives</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer text-xs font-bold text-slate-700 hover:text-[#11253e] transition-colors select-none">
                <input
                  type="checkbox"
                  checked={sendProspectConfirmation}
                  onChange={(e) => setSendProspectConfirmation(e.target.checked)}
                  disabled={!isAdmin || saving || loadingSettings}
                  className="w-4 h-4 rounded text-[#f99d1c] focus:ring-[#f99d1c] border-slate-300 disabled:cursor-not-allowed"
                />
                <span>Send automated "Thank You" confirmation email to the prospect</span>
              </label>
            </div>
          </div>

          {/* Alerts */}
          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200/80 rounded-2xl text-xs font-bold text-emerald-700 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200/80 rounded-2xl text-xs font-bold text-red-700 flex items-center gap-2 animate-in fade-in">
              <AlertTriangle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit Action */}
          <div className="flex items-center justify-end pt-3 border-t border-gray-100">
            {isAdmin ? (
              <button
                type="submit"
                disabled={saving || loadingSettings}
                className="inline-flex items-center justify-center gap-2 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-extrabold px-7 py-3.5 rounded-xl shadow-md shadow-[#f99d1c]/25 transition-all shrink-0 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Saving Settings...</span>
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    <span>Save Delivery Settings</span>
                  </>
                )}
              </button>
            ) : (
              <div className="text-xs font-bold text-slate-400 italic">
                Editing restricted to Super Admin & Super User
              </div>
            )}
          </div>
        </form>
      </div>

      {/* CRM Product Inbound Leads Queue */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#11253e] flex items-center justify-center font-bold">
              <Inbox size={20} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#11253e]">SahajCRM Inbound Product Leads</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Leads submitted through the CRM product enquiry form and delivered to your configured email.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {leads.length} Total Leads
            </span>
            <button
              type="button"
              onClick={fetchLeads}
              disabled={loadingLeads}
              className="p-2 text-slate-500 hover:text-[#11253e] hover:bg-slate-100 rounded-xl transition-all"
              title="Refresh Leads"
            >
              <RefreshCw size={16} className={loadingLeads ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/75 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3.5">Prospect Name</th>
                <th className="px-4 py-3.5">Company</th>
                <th className="px-4 py-3.5">Email ID</th>
                <th className="px-4 py-3.5">Phone Number</th>
                <th className="px-4 py-3.5">Submitted Date</th>
                <th className="px-4 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loadingLeads ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Loader2 size={24} className="animate-spin text-[#f99d1c] mx-auto mb-2" />
                    <span>Loading CRM product leads...</span>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <p className="font-semibold text-slate-600">No CRM product leads yet.</p>
                    <p className="text-xs text-slate-400 mt-1">
                      When visitors submit the Enquiry Form on the SahajCRM landing page, their submissions will be displayed here and delivered to the configured email above.
                    </p>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-[#11253e]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#11253e]/5 text-[#11253e] flex items-center justify-center font-bold text-xs shrink-0">
                          {lead.name[0]?.toUpperCase()}
                        </div>
                        <span>{lead.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">
                      <div className="flex items-center gap-1.5">
                        <Building2 size={13} className="text-slate-400 shrink-0" />
                        <span>{lead.company}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                      <a href={`mailto:${lead.email}`} className="text-[#f99d1c] hover:underline">
                        {lead.email}
                      </a>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                      {lead.phone ? (
                        <div className="flex items-center gap-1">
                          <Phone size={12} className="text-slate-400 shrink-0" />
                          <span>{lead.phone}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Not provided</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 text-[11px]">
                      {new Date(lead.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                        <UserCheck size={11} />
                        {lead.status || "New"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
