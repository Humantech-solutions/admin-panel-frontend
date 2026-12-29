"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  UserPlus,
  Eye,
  Loader2,
  Filter,
  CalendarClock,
  Mail,
  Phone,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLead,
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  LeadStatus,
  STATUS_BADGE_STYLES,
  isTerminalStatus,
  formatCurrency,
  formatDate,
} from "@/lib/salesApi";
import { LeadPriorityBadge, DuplicateLeadBadge } from "@/components/sales/SalesBadges";

function MyLeadsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";

  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Only the newest request may update the list, so a slow reply never overwrites newer data
  const latestRequest = useRef(0);

  // silent: a background refresh, with no spinner or error pop-up
  const fetchLeads = useCallback(async (silent = false) => {
    const requestId = ++latestRequest.current;
    if (!silent) setLoading(true);
    try {
      const { ok, data } = await salesApi.getLeads({
        search: search.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        priority: priorityFilter !== "all" ? priorityFilter : undefined,
        source: sourceFilter !== "all" ? sourceFilter : undefined,
      });
      if (requestId !== latestRequest.current) return;
      if (ok && data.success) {
        setLeads(data.leads || []);
      } else if (!silent) {
        toast.error(data.message || "Failed to load leads.");
      }
    } catch {
      if (!silent) toast.error("Unable to connect to server.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sourceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => fetchLeads(), 200);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  // Auto-refresh every 30 seconds and when the user returns to the tab
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") fetchLeads(true);
    };
    const interval = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [fetchLeads]);

  const handleQuickStatusChange = async (leadId: string, newStatus: LeadStatus) => {
    if (
      isTerminalStatus(newStatus) &&
      !window.confirm(`Mark this lead as ${newStatus}? This is a final status and only an Admin can reopen it.`)
    ) {
      return;
    }
    setUpdatingId(leadId);
    try {
      const { ok, data } = await salesApi.updateLeadStatus(leadId, { status: newStatus });
      if (ok && data.success) {
        latestRequest.current++; // drop any refresh that still carries the old status
        setLeads((prev) =>
          prev.map((l) => (l._id === leadId ? { ...l, status: newStatus, updatedAt: new Date().toISOString() } : l))
        );
        toast.success(`Status updated to ${newStatus}`);
      } else {
        toast.error(data.message || "Failed to update status.");
      }
    } catch {
      toast.error("Network error updating status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">My Leads</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage all leads assigned to you ({leads.length} {leads.length === 1 ? "lead" : "leads"}).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/sales/leads/new"
            className="inline-flex items-center gap-2 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md shadow-[#f99d1c]/25 transition-all active:scale-95"
          >
            <UserPlus size={17} />
            Add New Lead
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by lead name, company, email, phone, location…"
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] focus:outline-none focus:border-[#f99d1c] focus:bg-white transition-all"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400 px-1">
            <Filter size={14} /> Filters:
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
          >
            <option value="all">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
          >
            <option value="all">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
          >
            <option value="all">All Sources</option>
            {LEAD_SOURCES.map((src) => (
              <option key={src} value={src}>{src}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[900px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Lead / Company</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Source / Priority</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Deal Value</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Next Follow-up</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center">
                    <Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Loading your leads…</p>
                  </td>
                </tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center">
                        <Users className="text-gray-300" size={28} />
                      </div>
                      <div>
                        <p className="text-gray-600 font-semibold text-sm">No leads found</p>
                        <p className="text-gray-400 text-xs mt-1">
                          {search || statusFilter !== "all" || priorityFilter !== "all" || sourceFilter !== "all"
                            ? "Try clearing your filters to see all your leads."
                            : "Create your first lead to start building your sales pipeline."}
                        </p>
                      </div>
                      <Link
                        href="/sales/leads/new"
                        className="mt-2 inline-flex items-center gap-1.5 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-bold px-4 py-2 rounded-xl"
                      >
                        <UserPlus size={14} /> Add New Lead
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <Link href={`/sales/leads/${lead._id}`} className="font-bold text-sm text-[#11253e] hover:text-[#f99d1c] transition-colors block">
                        {lead.leadName}
                      </Link>
                      {lead.duplicateStatus && lead.duplicateStatus !== "none" && (
                        <div className="mt-1"><DuplicateLeadBadge state={lead.duplicateStatus} /></div>
                      )}
                      <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[220px]">
                        {lead.companyName || lead.serviceInterestedIn || lead.industry || "—"}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-0.5 text-xs">
                        {lead.contactPersonName && (
                          <p className="font-semibold text-gray-700">{lead.contactPersonName}</p>
                        )}
                        <p className="text-gray-500 flex items-center gap-1">
                          <Mail size={11} className="text-gray-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{lead.email}</span>
                        </p>
                        {lead.phone && (
                          <p className="text-gray-500 flex items-center gap-1">
                            <Phone size={11} className="text-gray-400 shrink-0" />
                            <span>{lead.phone}</span>
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-xs font-medium text-gray-600">
                          {(lead.leadSource as string) === "Manual" ? "Sales Sourced" : lead.leadSource}
                        </span>
                        <LeadPriorityBadge priority={lead.priority} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-[#11253e]">
                      {formatCurrency(lead.estimatedDealValue)}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={lead.status}
                        disabled={updatingId === lead._id || isTerminalStatus(lead.status) || (!!lead.duplicateStatus && ["pending", "rejected", "superseded"].includes(lead.duplicateStatus))}
                        title={
                          lead.duplicateStatus === "pending"
                            ? "Waiting for Admin duplicate approval"
                            : lead.duplicateStatus === "rejected" || lead.duplicateStatus === "superseded"
                            ? lead.inactiveReason || "Inactive duplicate"
                            : isTerminalStatus(lead.status)
                            ? "Closed lead — only an Admin can reopen it"
                            : undefined
                        }
                        onChange={(e) => handleQuickStatusChange(lead._id, e.target.value as LeadStatus)}
                        className={`text-xs font-semibold rounded-full px-3 py-1 border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#f99d1c]/30 transition-all disabled:opacity-60 ${
                          STATUS_BADGE_STYLES[lead.status] || "bg-gray-50 text-gray-700 border-gray-200"
                        }`}
                        aria-label={`Change status for ${lead.leadName}`}
                      >
                        {LEAD_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-[#11253e]">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      {lead.nextFollowUpDate ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#11253e]">
                          <CalendarClock size={13} className="text-[#f99d1c]" />
                          {formatDate(lead.nextFollowUpDate)}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">Not set</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/sales/leads/${lead._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#11253e]/5 hover:bg-[#11253e] text-[#11253e] hover:text-white text-xs font-bold transition-all"
                      >
                        <Eye size={13} />
                        View
                      </Link>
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

export default function SalesMyLeadsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#f99d1c]" size={28} /></div>}>
      <MyLeadsContent />
    </Suspense>
  );
}
