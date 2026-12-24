"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Loader2,
  Eye,
  X,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLead,
  LEAD_STATUSES,
  LeadStatus,
  formatDate,
  formatCurrency,
} from "@/lib/salesApi";
import { isTerminalStatus } from "@/lib/salesApi";
import { LeadStatusBadge, LeadPriorityBadge } from "@/components/sales/SalesBadges";

const TABS = [
  { key: "scheduled", label: "All Scheduled" },
  { key: "today", label: "Today" },
  { key: "overdue", label: "Overdue" },
  { key: "upcoming", label: "Upcoming" },
] as const;

export default function SalesFollowUpsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("scheduled");
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalLead, setModalLead] = useState<SalesLead | null>(null);
  const [note, setNote] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [markCompleted, setMarkCompleted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchFollowUps = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data } = await salesApi.getLeads({ followUp: tab });
      if (ok && data.success) {
        setLeads(data.leads || []);
      } else {
        toast.error(data.message || "Failed to load follow-ups.");
      }
    } catch {
      toast.error("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  const openLogModal = (lead: SalesLead) => {
    setModalLead(lead);
    setNote("");
    setNextDate("");
    setNewStatus(lead.status);
    setMarkCompleted(true);
  };

  const handleLogFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalLead || !note.trim()) return;
    if (
      newStatus !== modalLead.status &&
      isTerminalStatus(newStatus) &&
      !window.confirm(`Mark this lead as ${newStatus}? This is a final status and only an Admin can reopen it.`)
    ) {
      return;
    }
    setSubmitting(true);
    try {
      const { ok, data } = await salesApi.addLeadActivity(modalLead._id, {
        type: markCompleted ? "follow_up_completed" : "follow_up_scheduled",
        description: note.trim(),
        nextFollowUpDate: nextDate || (markCompleted ? null : undefined),
        markCompleted,
        newStatus: (newStatus && newStatus !== modalLead.status ? newStatus : undefined) as LeadStatus | undefined,
      });
      if (ok && data.success) {
        toast.success("Follow-up updated.");
        setModalLead(null);
        fetchFollowUps();
      } else {
        toast.error(data.message || "Failed to update follow-up.");
      }
    } catch {
      toast.error("Network error updating follow-up.");
    } finally {
      setSubmitting(false);
    }
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Follow-ups</h1>
          <p className="text-gray-500 text-sm mt-1">
            Stay on top of scheduled calls, meetings, and overdue prospect follow-ups.
          </p>
        </div>
        <button
          onClick={fetchFollowUps}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm font-semibold rounded-xl"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm w-fit">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              tab === t.key
                ? "bg-[#11253e] text-white shadow-sm"
                : "text-gray-500 hover:text-[#11253e] hover:bg-gray-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[780px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Lead</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Deal Value</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Follow-up Date</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Loading follow-ups…</p>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <CalendarClock size={36} className="mx-auto text-gray-200 mb-3" />
                    <p className="text-gray-600 font-semibold text-sm">No follow-ups in this view</p>
                    <p className="text-gray-400 text-xs mt-1">
                      You&apos;re all caught up! Schedule a follow-up from any lead detail page.
                    </p>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => {
                  const isOverdue =
                    lead.nextFollowUpDate &&
                    new Date(lead.nextFollowUpDate) < startOfToday &&
                    !["Converted", "Not Converted"].includes(lead.status);
                  return (
                    <tr key={lead._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <Link href={`/sales/leads/${lead._id}`} className="font-bold text-sm text-[#11253e] hover:text-[#f99d1c]">
                          {lead.leadName}
                        </Link>
                        <p className="text-xs text-gray-400 mt-0.5">{lead.companyName || "—"}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-600">
                        <p className="font-semibold">{lead.contactPersonName || "—"}</p>
                        <p className="text-gray-400">{lead.email}</p>
                        {lead.phone && <p className="text-gray-400">{lead.phone}</p>}
                      </td>
                      <td className="px-5 py-4"><LeadPriorityBadge priority={lead.priority} /></td>
                      <td className="px-5 py-4"><LeadStatusBadge status={lead.status} /></td>
                      <td className="px-5 py-4 text-sm font-bold text-[#11253e]">{formatCurrency(lead.estimatedDealValue)}</td>
                      <td className="px-5 py-4">
                        {lead.nextFollowUpDate ? (
                          <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${isOverdue ? "text-red-600" : "text-[#11253e]"}`}>
                            {isOverdue ? <AlertTriangle size={13} /> : <CalendarClock size={13} className="text-[#f99d1c]" />}
                            {formatDate(lead.nextFollowUpDate)}
                            {isOverdue && <span className="text-[10px] bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">Overdue</span>}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Needs scheduling</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openLogModal(lead)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-bold transition-all"
                          >
                            <CheckCircle2 size={13} /> Log
                          </button>
                          <Link
                            href={`/sales/leads/${lead._id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-[#11253e] text-gray-700 hover:text-white text-xs font-bold transition-all"
                          >
                            <Eye size={13} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log / Complete Follow-up Modal */}
      {modalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#11253e]">Log Follow-up</h2>
                <p className="text-xs text-gray-400 mt-0.5">{modalLead.leadName}</p>
              </div>
              <button onClick={() => setModalLead(null)} className="text-gray-400 hover:text-[#11253e]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleLogFollowUp} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Follow-up Note *</label>
                <textarea
                  rows={3}
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What happened during the follow-up?"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Next Follow-up</label>
                  <input
                    type="date"
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                  <select
                    value={newStatus}
                    disabled={isTerminalStatus(modalLead.status)}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
                  >
                    {LEAD_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={markCompleted}
                  onChange={(e) => setMarkCompleted(e.target.checked)}
                  className="accent-emerald-600"
                />
                Mark this follow-up as completed
              </label>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalLead(null)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
