"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  CopyCheck,
  Loader2,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
  GitMerge,
  UserCheck,
  XCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  DuplicateLeadRequest,
  SalesTeamMember,
  formatDateTime,
} from "@/lib/salesApi";
import { DuplicateStatusBadge, LeadStatusBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";
import { useCompanies } from "@/lib/useCompanies";

function DuplicateLeadsContent() {
  const { user } = useAuth();
  const { companies } = useCompanies();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get("company") || "";

  const isSuper = ["superadmin", "super_user"].includes(user?.role || "");
  const isAdmin = ["superadmin", "super_user", "company_admin"].includes(user?.role || "");

  const [requests, setRequests] = useState<DuplicateLeadRequest[]>([]);
  const [team, setTeam] = useState<SalesTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [selectedCompany, setSelectedCompany] = useState(urlCompany);

  // Resolution modal
  const [activeReq, setActiveReq] = useState<DuplicateLeadRequest | null>(null);
  const [action, setAction] = useState<"retain" | "merge" | "reassign" | "reject">("retain");
  const [assignToUserId, setAssignToUserId] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [resolving, setResolving] = useState(false);

  const effectiveCompany = selectedCompany || urlCompany || undefined;

  const fetchAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [reqRes, teamRes] = await Promise.all([
        salesApi.getAdminDuplicateRequests({
          companyId: effectiveCompany,
          status: statusFilter !== "all" ? statusFilter : undefined,
        }),
        salesApi.getSalesTeam({ companyId: effectiveCompany }),
      ]);
      if (reqRes.ok && reqRes.data.success) setRequests(reqRes.data.requests || []);
      if (teamRes.ok && teamRes.data.success) setTeam(teamRes.data.team || []);
    } catch {
      toast.error("Failed to fetch duplicate requests.");
    } finally {
      setLoading(false);
    }
  }, [effectiveCompany, statusFilter, isAdmin]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openResolveModal = (req: DuplicateLeadRequest, defaultAction: "retain" | "merge" | "reassign" | "reject") => {
    const requesterId = typeof req.requestedBy === "object" ? req.requestedBy._id : String(req.requestedBy);
    setActiveReq(req);
    setAction(defaultAction);
    setAssignToUserId(defaultAction === "reassign" ? requesterId : "");
    setAdminNotes("");
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReq) return;
    setResolving(true);
    try {
      const { ok, data } = await salesApi.resolveDuplicateRequest(activeReq._id, {
        action,
        assignToUserId: assignToUserId || undefined,
        adminNotes: adminNotes.trim() || undefined,
      });
      if (ok && data.success) {
        toast.success(data.message || "Request resolved.");
        setActiveReq(null);
        fetchAll();
      } else {
        toast.error(data.message || "Failed to resolve request.");
      }
    } catch {
      toast.error("Network error resolving request.");
    } finally {
      setResolving(false);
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
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Duplicate Lead Reviews</h1>
          <p className="text-gray-500 text-sm mt-1">
            Review duplicate submissions and ownership requests from Sales employees.
          </p>
        </div>
        <button
          onClick={fetchAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm font-semibold rounded-xl"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm">
          {["pending", "all", "retained", "merged", "reassigned", "rejected"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                statusFilter === st ? "bg-[#11253e] text-white shadow-sm" : "text-gray-500 hover:bg-gray-50"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        {isSuper && companies.length > 0 && (
          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
          >
            <option value="">All Companies</option>
            {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        )}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center">
          <Loader2 className="w-7 h-7 text-[#f99d1c] animate-spin mx-auto mb-2" />
          <p className="text-sm text-gray-400">Loading duplicate review requests…</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-2xl p-16 text-center">
          <CopyCheck size={38} className="mx-auto text-gray-200 mb-3" />
          <p className="text-gray-600 font-semibold text-sm">No {statusFilter === "all" ? "" : statusFilter} requests</p>
          <p className="text-gray-400 text-xs mt-1">All duplicate lead submissions are up to date.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const existing = typeof req.existingLeadId === "object" ? req.existingLeadId : null;
            const owner = typeof req.currentOwnerId === "object" ? req.currentOwnerId : null;
            const requester = typeof req.requestedBy === "object" ? req.requestedBy : null;
            const sub = req.submittedData || {};

            return (
              <div key={req._id} className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <DuplicateStatusBadge status={req.status} />
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      {req.requestType === "duplicate_review" ? "Duplicate Review" : "Ownership Request"}
                    </span>
                    <span className="text-xs text-gray-400">· {formatDateTime(req.createdAt)}</span>
                  </div>
                  {req.status === "pending" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => openResolveModal(req, "retain")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-xs font-bold transition-all"
                      >
                        <CheckCircle2 size={13} /> Retain
                      </button>
                      <button
                        onClick={() => openResolveModal(req, "merge")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-200 text-xs font-bold transition-all"
                      >
                        <GitMerge size={13} /> Merge
                      </button>
                      <button
                        onClick={() => openResolveModal(req, "reassign")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-xs font-bold transition-all"
                      >
                        <UserCheck size={13} /> Reassign
                      </button>
                      <button
                        onClick={() => openResolveModal(req, "reject")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-bold transition-all"
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Existing Lead */}
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Existing Lead</p>
                    <p className="text-sm font-bold text-[#11253e]">{existing?.leadName || "—"}</p>
                    <p className="text-gray-600">{existing?.email || "—"} {existing?.phone ? `· ${existing.phone}` : ""}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <LeadStatusBadge status={existing?.status} />
                      <span className="text-gray-500">
                        Current Owner: <strong className="text-[#11253e]">{owner?.name || "—"}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Submitted Request */}
                  <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/70 space-y-1.5">
                    <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Requested By</p>
                    <p className="text-sm font-bold text-[#11253e]">{requester?.name || "—"} <span className="text-xs font-normal text-gray-500">({requester?.email || "—"})</span></p>
                    <p className="text-gray-700">{req.reason}</p>
                    {Boolean(sub.companyName || sub.contactPersonName || sub.notes) && (
                      <p className="text-[11px] text-gray-500 pt-1">
                        Submitted: {[sub.contactPersonName, sub.companyName, sub.phone, sub.serviceInterestedIn].filter(Boolean).map(String).join(" · ")}
                      </p>
                    )}
                  </div>
                </div>

                {req.adminNotes && (
                  <p className="text-xs text-purple-700 bg-purple-50 border border-purple-200 rounded-xl px-4 py-2.5">
                    <strong>Admin Resolution Note:</strong> {req.adminNotes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Resolve Modal */}
      {activeReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11253e] capitalize">{action} Request</h2>
              <button onClick={() => setActiveReq(null)} className="text-gray-400 hover:text-[#11253e]"><X size={20} /></button>
            </div>
            <form onSubmit={handleResolve} className="p-6 space-y-4">
              <p className="text-xs text-gray-500">
                {action === "retain" && "Keep the existing lead and its current owner unchanged."}
                {action === "merge" && "Fill any blank fields and append notes from this duplicate submission into the existing lead, preserving all activity history."}
                {action === "reassign" && "Transfer ownership of the existing lead to the selected Sales employee."}
                {action === "reject" && "Reject this ownership/duplicate review request without modifying the lead."}
              </p>

              {(action === "reassign" || action === "merge") && (
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    {action === "reassign" ? "Assign Ownership To *" : "Change Owner To (Optional)"}
                  </label>
                  <select
                    required={action === "reassign"}
                    value={assignToUserId}
                    onChange={(e) => setAssignToUserId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e]"
                  >
                    <option value="">{action === "merge" ? "Keep current owner" : "Select employee…"}</option>
                    {team.map((m) => (
                      <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Admin Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Add context visible in the audit history and to the requester…"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:border-[#f99d1c] outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setActiveReq(null)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm">Cancel</button>
                <button type="submit" disabled={resolving} className="flex-1 py-2.5 bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60 capitalize">
                  {resolving ? <Loader2 size={14} className="animate-spin" /> : null}
                  Confirm {action}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DuplicateLeadsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#f99d1c]" size={28} /></div>}>
      <DuplicateLeadsContent />
    </Suspense>
  );
}
