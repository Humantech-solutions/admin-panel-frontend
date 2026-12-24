"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Loader2,
  GitMerge,
  Eye,
  X,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Activity,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLead,
  SalesTeamMember,
  SalesLeadActivity,
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  LEAD_SOURCES,
  OPEN_STATUSES,
  isTerminalStatus,
  LeadStatus,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/salesApi";
import { LeadStatusBadge, LeadPriorityBadge, ActivityTypeBadge, DuplicateLeadBadge } from "@/components/sales/SalesBadges";
import DuplicateReviewModal from "@/components/sales/DuplicateReviewModal";
import { useAuth } from "@/context/AuthContext";
import { useCompanies } from "@/lib/useCompanies";

function AdminSalesLeadsContent() {
  const { user } = useAuth();
  const { companies } = useCompanies();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get("company") || "";

  const isSuper = ["superadmin", "super_user"].includes(user?.role || "");
  const isAdmin = ["superadmin", "super_user", "company_admin"].includes(user?.role || "");

  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [team, setTeam] = useState<SalesTeamMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCompany, setSelectedCompany] = useState(urlCompany);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [employeeFilter, setEmployeeFilter] = useState("all");

  // View / Reassign modal
  const [viewLead, setViewLead] = useState<SalesLead | null>(null);
  const [viewActivities, setViewActivities] = useState<SalesLeadActivity[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState("");
  const [reassigning, setReassigning] = useState(false);
  const [reopenStatus, setReopenStatus] = useState<LeadStatus>("Follow-up");
  const [reopenNote, setReopenNote] = useState("");
  const [reopening, setReopening] = useState(false);
  const [duplicateReviewId, setDuplicateReviewId] = useState<string | null>(null);

  // Merge modal
  const [showMerge, setShowMerge] = useState(false);
  const [sourceLeadId, setSourceLeadId] = useState("");
  const [targetLeadId, setTargetLeadId] = useState("");
  const [mergeOwnerId, setMergeOwnerId] = useState("");
  const [merging, setMerging] = useState(false);

  const effectiveCompany = selectedCompany || urlCompany || undefined;

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [leadsRes, teamRes] = await Promise.all([
        salesApi.getLeads({
          companyId: effectiveCompany,
          search: search.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
          priority: priorityFilter !== "all" ? priorityFilter : undefined,
          source: sourceFilter !== "all" ? sourceFilter : undefined,
          employeeId: employeeFilter !== "all" ? employeeFilter : undefined,
        }),
        salesApi.getSalesTeam({ companyId: effectiveCompany }),
      ]);
      if (leadsRes.ok && leadsRes.data.success) setLeads(leadsRes.data.leads || []);
      if (teamRes.ok && teamRes.data.success) setTeam(teamRes.data.team || []);
    } catch {
      toast.error("Failed to fetch company leads.");
    } finally {
      setLoading(false);
    }
  }, [effectiveCompany, search, statusFilter, priorityFilter, sourceFilter, employeeFilter, isAdmin]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const openLeadModal = async (lead: SalesLead) => {
    setViewLead(lead);
    setReopenStatus("Follow-up");
    setReopenNote("");
    setNewOwnerId(typeof lead.assignedTo === "object" ? lead.assignedTo._id : String(lead.assignedTo));
    setLoadingDetail(true);
    try {
      const { ok, data } = await salesApi.getLeadById(lead._id);
      if (ok && data.success) {
        setViewLead(data.lead);
        setViewActivities(data.activities || []);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleReopen = async () => {
    if (!viewLead) return;
    if (!reopenNote.trim()) {
      toast.error("Please enter a reason for reopening this lead.");
      return;
    }
    if (!window.confirm(`Reopen "${viewLead.leadName}" as ${reopenStatus}? This is recorded in the audit history.`)) return;
    setReopening(true);
    try {
      const { ok, data } = await salesApi.reopenLead(viewLead._id, { status: reopenStatus, note: reopenNote.trim() });
      if (ok && data.success) {
        toast.success(data.message || "Lead reopened.");
        setReopenNote("");
        await openLeadModal(viewLead);
        loadData();
      } else {
        toast.error(data.message || "Failed to reopen lead.");
      }
    } catch {
      toast.error("Network error reopening lead.");
    } finally {
      setReopening(false);
    }
  };

  const handleReassignOwner = async () => {
    if (!viewLead || !newOwnerId) return;
    setReassigning(true);
    try {
      const { ok, data } = await salesApi.updateLead(viewLead._id, { assignedTo: newOwnerId });
      if (ok && data.success) {
        toast.success("Lead ownership updated.");
        setViewLead(data.lead || viewLead);
        loadData();
        const detail = await salesApi.getLeadById(viewLead._id);
        if (detail.ok && detail.data.success) setViewActivities(detail.data.activities || []);
      } else {
        toast.error(data.message || "Failed to reassign lead.");
      }
    } catch {
      toast.error("Network error reassigning lead.");
    } finally {
      setReassigning(false);
    }
  };

  const handleMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceLeadId || !targetLeadId || sourceLeadId === targetLeadId) {
      toast.error("Please select two different leads to merge.");
      return;
    }
    setMerging(true);
    try {
      const { ok, data } = await salesApi.mergeLeads({
        sourceLeadId,
        targetLeadId,
        assignToUserId: mergeOwnerId || undefined,
      });
      if (ok && data.success) {
        toast.success("Leads merged successfully with all history preserved!");
        setShowMerge(false);
        setSourceLeadId("");
        setTargetLeadId("");
        setMergeOwnerId("");
        loadData();
      } else {
        toast.error(data.message || "Failed to merge leads.");
      }
    } catch {
      toast.error("Network error merging leads.");
    } finally {
      setMerging(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-16 bg-red-50 border border-red-200 rounded-3xl p-8 text-center">
        <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-red-800">Admin Access Required</h2>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">All Company Sales Leads</h1>
          <p className="text-gray-500 text-sm mt-1">
            Company-wide visibility across all Sales employees, ownership, and lead merging ({leads.length}).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm font-semibold rounded-xl"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button
            onClick={() => setShowMerge(true)}
            disabled={leads.length < 2}
            className="inline-flex items-center gap-2 bg-[#11253e] hover:bg-[#1a385c] text-white text-sm font-semibold px-4 py-2.5 rounded-xl disabled:opacity-50"
          >
            <GitMerge size={16} /> Merge Leads
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by name, email, company, phone…"
              className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
            />
          </div>
          {isSuper && companies.length > 0 && (
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
            >
              <option value="">All Companies</option>
              {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <select value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
            <option value="all">All Sales Owners</option>
            {team.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
            <option value="all">All Statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
            <option value="all">All Priorities</option>
            {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
            <option value="all">All Sources</option>
            {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[980px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Lead / Company</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Lead Owner</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Created By</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Value</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Created</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="px-6 py-14 text-center"><Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto" /></td></tr>
              ) : leads.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-16 text-center text-sm text-gray-400">No leads found matching your filters.</td></tr>
              ) : (
                leads.map((lead) => {
                  const owner = typeof lead.assignedTo === "object" ? lead.assignedTo : null;
                  const creator = typeof lead.createdBy === "object" ? lead.createdBy : null;
                  return (
                    <tr key={lead._id} className="hover:bg-gray-50/50">
                      <td className="px-5 py-4">
                        <p className="font-bold text-sm text-[#11253e]">{lead.leadName}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-gray-400">{lead.companyName || lead.leadSource}</span>
                          <LeadPriorityBadge priority={lead.priority} />
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-600">
                        <p className="font-semibold">{lead.contactPersonName || "—"}</p>
                        <p className="text-gray-400">{lead.email}</p>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-[#11253e]">
                        {owner?.name || "—"}
                        {owner?.email && <p className="text-[11px] font-normal text-gray-400">{owner.email}</p>}
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-500">{creator?.name || "—"}</td>
                      <td className="px-5 py-4">
                        <LeadStatusBadge status={lead.status} />
                        {lead.duplicateStatus && lead.duplicateStatus !== "none" && (
                          <div className="mt-1 flex items-center gap-1.5">
                            <DuplicateLeadBadge state={lead.duplicateStatus} />
                            <button onClick={() => setDuplicateReviewId(lead._id)} className="text-[10px] font-bold text-[#f99d1c] hover:underline">
                              {lead.duplicateStatus === "pending" ? "Review" : "View"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-sm font-bold text-[#11253e]">{formatCurrency(lead.estimatedDealValue)}</td>
                      <td className="px-5 py-4 text-xs text-gray-500">{formatDate(lead.createdAt)}</td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openLeadModal(lead)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#11253e]/5 hover:bg-[#11253e] text-[#11253e] hover:text-white text-xs font-bold transition-all"
                        >
                          <Eye size={13} /> Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {duplicateReviewId && (
        <DuplicateReviewModal leadId={duplicateReviewId} onClose={() => setDuplicateReviewId(null)} onDecided={loadData} />
      )}

      {/* Lead Detail & Reassign Modal */}
      {viewLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg font-bold text-[#11253e]">{viewLead.leadName}</h2>
                <p className="text-xs text-gray-400">{viewLead.email} · {viewLead.phone || "No phone"}</p>
              </div>
              <button onClick={() => setViewLead(null)} className="text-gray-400 hover:text-[#11253e]"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                <LeadStatusBadge status={viewLead.status} />
                <LeadPriorityBadge priority={viewLead.priority} />
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-bold">{formatCurrency(viewLead.estimatedDealValue)}</span>
              </div>

              {/* Reopen closed lead (Admin only) */}
              {isTerminalStatus(viewLead.status) && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2.5">
                  <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <RotateCcw size={15} /> Reopen Closed Lead
                  </p>
                  <p className="text-[11px] text-amber-800">
                    This lead is {viewLead.status}. Closed leads cannot be moved by Sales. Reopening is recorded in the audit history.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={reopenStatus}
                      onChange={(e) => setReopenStatus(e.target.value as LeadStatus)}
                      className="px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-[#11253e]"
                    >
                      {OPEN_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <input
                      type="text"
                      value={reopenNote}
                      onChange={(e) => setReopenNote(e.target.value)}
                      placeholder="Reason for reopening (required)"
                      className="flex-1 px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-medium text-[#11253e]"
                    />
                    <button
                      onClick={handleReopen}
                      disabled={reopening}
                      className="px-4 py-2 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-bold disabled:opacity-50"
                    >
                      {reopening ? "Reopening…" : "Reopen Lead"}
                    </button>
                  </div>
                </div>
              )}

              {/* Reassign Owner Control */}
              <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <UserCheck size={15} /> Reassign Lead Ownership
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={newOwnerId}
                    onChange={(e) => setNewOwnerId(e.target.value)}
                    className="flex-1 px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-semibold text-[#11253e]"
                  >
                    {team.map((m) => (
                      <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                    ))}
                  </select>
                  <button
                    onClick={handleReassignOwner}
                    disabled={reassigning}
                    className="px-4 py-2 rounded-xl bg-[#11253e] hover:bg-[#1a385c] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {reassigning ? "Saving…" : "Assign Owner"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl"><span className="text-gray-400 font-bold uppercase text-[10px]">Company</span><p className="font-semibold text-[#11253e] mt-0.5">{viewLead.companyName || "—"}</p></div>
                <div className="p-3 bg-gray-50 rounded-xl"><span className="text-gray-400 font-bold uppercase text-[10px]">Contact</span><p className="font-semibold text-[#11253e] mt-0.5">{viewLead.contactPersonName || "—"}</p></div>
                <div className="p-3 bg-gray-50 rounded-xl"><span className="text-gray-400 font-bold uppercase text-[10px]">Source</span><p className="font-semibold text-[#11253e] mt-0.5">{viewLead.leadSource}</p></div>
                <div className="p-3 bg-gray-50 rounded-xl"><span className="text-gray-400 font-bold uppercase text-[10px]">Next Follow-up</span><p className="font-semibold text-[#11253e] mt-0.5">{formatDate(viewLead.nextFollowUpDate)}</p></div>
              </div>

              {viewLead.notes && (
                <div className="p-4 bg-gray-50 rounded-xl text-xs">
                  <p className="font-bold text-gray-400 uppercase text-[10px] mb-1">Notes</p>
                  <p className="text-gray-700 whitespace-pre-wrap">{viewLead.notes}</p>
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold text-[#11253e] uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Activity size={14} /> Activity History ({viewActivities.length})
                </h3>
                {loadingDetail ? (
                  <Loader2 className="animate-spin text-[#f99d1c] mx-auto" size={20} />
                ) : viewActivities.length === 0 ? (
                  <p className="text-xs text-gray-400">No activities recorded.</p>
                ) : (
                  <div className="space-y-2.5">
                    {viewActivities.map((act) => (
                      <div key={act._id} className="p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <ActivityTypeBadge type={act.type} />
                          <span className="text-[10px] text-gray-400">{formatDateTime(act.createdAt)}</span>
                        </div>
                        <p className="font-bold text-[#11253e] mt-1">{act.title}</p>
                        {act.description && <p className="text-gray-600 mt-0.5">{act.description}</p>}
                        <p className="text-[10px] text-gray-400 mt-1">By {act.employeeName}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Merge Leads Modal */}
      {showMerge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11253e]">Merge Duplicate Leads</h2>
              <button onClick={() => setShowMerge(false)} className="text-gray-400 hover:text-[#11253e]"><X size={20} /></button>
            </div>
            <form onSubmit={handleMerge} className="p-6 space-y-4">
              <p className="text-xs text-gray-500">
                The source lead will be archived and merged into the target lead. All empty fields, notes, and <strong>complete activity history</strong> will be preserved.
              </p>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Source Lead (Will be archived)</label>
                <select required value={sourceLeadId} onChange={(e) => setSourceLeadId(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
                  <option value="">Select source lead…</option>
                  {leads.map((l) => <option key={l._id} value={l._id}>{l.leadName} ({l.email})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Target Lead (Retained)</label>
                <select required value={targetLeadId} onChange={(e) => setTargetLeadId(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
                  <option value="">Select target lead…</option>
                  {leads.filter((l) => l._id !== sourceLeadId).map((l) => <option key={l._id} value={l._id}>{l.leadName} ({l.email})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Assign Merged Lead To (Optional)</label>
                <select value={mergeOwnerId} onChange={(e) => setMergeOwnerId(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]">
                  <option value="">Keep target lead&apos;s current owner</option>
                  {team.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowMerge(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">Cancel</button>
                <button type="submit" disabled={merging} className="flex-1 py-2.5 bg-[#11253e] hover:bg-[#1a385c] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60">
                  {merging ? <Loader2 size={14} className="animate-spin" /> : <GitMerge size={14} />}
                  Merge Records
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminSalesLeadsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#f99d1c]" size={28} /></div>}>
      <AdminSalesLeadsContent />
    </Suspense>
  );
}
