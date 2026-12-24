"use client";

import { useEffect, useState } from "react";
import { X, Loader2, CheckCircle2, XCircle, Copy } from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLead,
  SalesTeamMember,
  OPEN_STATUSES,
  LeadStatus,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/salesApi";
import { LeadStatusBadge, DuplicateLeadBadge } from "@/components/sales/SalesBadges";

const ownerName = (l?: SalesLead | null) =>
  l && typeof l.assignedTo === "object" ? l.assignedTo.name : "—";

const FIELDS: { label: string; get: (l: SalesLead) => string }[] = [
  { label: "Lead / Company", get: (l) => l.leadName || "—" },
  { label: "Contact Person", get: (l) => l.contactPersonName || "—" },
  { label: "Company Name", get: (l) => l.companyName || "—" },
  { label: "Email", get: (l) => l.email || "—" },
  { label: "Phone", get: (l) => l.phone || "—" },
  { label: "Location", get: (l) => l.location || "—" },
  { label: "Website", get: (l) => l.website || "—" },
  { label: "Service / Product", get: (l) => l.serviceInterestedIn || "—" },
  { label: "Source", get: (l) => l.leadSource || "—" },
  { label: "Industry", get: (l) => l.industry || "—" },
  { label: "Deal Value", get: (l) => formatCurrency(l.estimatedDealValue) },
  { label: "Priority", get: (l) => l.priority || "—" },
  { label: "Owner", get: (l) => ownerName(l) },
  { label: "Created", get: (l) => formatDate(l.createdAt) },
];

export default function DuplicateReviewModal({
  leadId,
  onClose,
  onDecided,
}: {
  leadId: string;
  onClose: () => void;
  onDecided?: () => void;
}) {
  const [lead, setLead] = useState<SalesLead | null>(null);
  const [original, setOriginal] = useState<SalesLead | null>(null);
  const [team, setTeam] = useState<SalesTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [comment, setComment] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [status, setStatus] = useState<LeadStatus>("New");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [leadRes, teamRes] = await Promise.all([salesApi.getLeadById(leadId), salesApi.getSalesTeam()]);
        if (!alive) return;
        if (leadRes.ok && leadRes.data.success) {
          setLead(leadRes.data.lead);
          setOriginal(leadRes.data.duplicateOf || null);
          const o = leadRes.data.lead.assignedTo;
          setOwnerId(typeof o === "object" ? o._id : String(o));
          const st = leadRes.data.lead.status;
          setStatus((OPEN_STATUSES as readonly string[]).includes(st) ? st : "New");
        } else {
          toast.error(leadRes.data.message || "Failed to load duplicate lead.");
        }
        if (teamRes.ok && teamRes.data.success) setTeam(teamRes.data.team || []);
      } catch {
        toast.error("Network error loading duplicate lead.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [leadId]);

  const decide = async (decision: "approve" | "reject") => {
    if (!lead) return;
    setSaving(true);
    try {
      const { ok, data } = await salesApi.decideDuplicate(lead._id, {
        decision,
        comment: comment.trim() || undefined,
        ...(decision === "approve" ? { assignToUserId: ownerId, status } : {}),
      });
      if (ok && data.success) {
        toast.success(data.message || "Saved.");
        onDecided?.();
        onClose();
      } else {
        toast.error(data.message || "Failed to save decision.");
      }
    } catch {
      toast.error("Network error saving decision.");
    } finally {
      setSaving(false);
    }
  };

  const pending = lead?.duplicateStatus === "pending";
  const history = lead?.duplicateApprovalHistory || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <Copy size={18} className="text-[#f99d1c]" />
            <h2 className="text-lg font-bold text-[#11253e]">Duplicate Lead Review</h2>
            {lead && <DuplicateLeadBadge state={lead.duplicateStatus} />}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-[#11253e]"><X size={20} /></button>
        </div>

        {loading || !lead ? (
          <div className="p-16 text-center"><Loader2 className="w-7 h-7 text-[#f99d1c] animate-spin mx-auto" /></div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Side by side */}
            <div className="border border-gray-100 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-[140px_1fr_1fr] bg-gray-50 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                <div className="px-4 py-3" />
                <div className="px-4 py-3 border-l border-gray-100">
                  Existing Lead {original && <span className="ml-1 inline-block align-middle"><LeadStatusBadge status={original.status} /></span>}
                </div>
                <div className="px-4 py-3 border-l border-gray-100 text-amber-700">
                  New Duplicate <span className="ml-1 inline-block align-middle"><LeadStatusBadge status={lead.status} /></span>
                </div>
              </div>
              {FIELDS.map((f) => {
                const a = original ? f.get(original) : "—";
                const b = f.get(lead);
                const same = original && a === b && a !== "—";
                return (
                  <div key={f.label} className="grid grid-cols-[140px_1fr_1fr] text-xs border-t border-gray-100">
                    <div className="px-4 py-2.5 font-bold text-gray-400 uppercase text-[10px] tracking-wider">{f.label}</div>
                    <div className={`px-4 py-2.5 border-l border-gray-100 font-medium text-[#11253e] break-words ${same ? "bg-amber-50/70" : ""}`}>{a}</div>
                    <div className={`px-4 py-2.5 border-l border-gray-100 font-medium text-[#11253e] break-words ${same ? "bg-amber-50/70" : ""}`}>{b}</div>
                  </div>
                );
              })}
              {!original && (
                <p className="px-4 py-3 text-xs text-gray-400 border-t border-gray-100">The original lead is no longer available.</p>
              )}
              <p className="px-4 py-2 text-[10px] text-gray-400 bg-gray-50 border-t border-gray-100">Highlighted rows have identical values.</p>
            </div>

            {(lead.notes || original?.notes) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-gray-50 rounded-xl"><p className="font-bold text-gray-400 uppercase text-[10px] mb-1">Existing notes</p><p className="whitespace-pre-wrap text-gray-700">{original?.notes || "—"}</p></div>
                <div className="p-3 bg-amber-50/60 rounded-xl"><p className="font-bold text-gray-400 uppercase text-[10px] mb-1">New notes</p><p className="whitespace-pre-wrap text-gray-700">{lead.notes || "—"}</p></div>
              </div>
            )}

            {/* Decision */}
            {pending ? (
              <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-amber-900">Approve or reject this duplicate</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Assign owner (on approve)</label>
                    <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-[#11253e]">
                      {team.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Status (on approve)</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as LeadStatus)} className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-semibold text-[#11253e]">
                      {OPEN_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                </div>
                {original && (
                  <p className="text-[11px] font-semibold text-amber-900 bg-amber-100/60 rounded-lg px-3 py-2">
                    Only one lead stays active. Approve: this new lead continues and the existing lead ({original.leadName}, owner{" "}
                    {ownerName(original)}) becomes Inactive, with the reason shown to its owner. Reject: this new lead becomes
                    Duplicate Rejected and the existing lead stays active.
                  </p>
                )}
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Comment (optional)"
                  className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs text-[#11253e]"
                />
                <div className="flex justify-end gap-3">
                  <button
                    disabled={saving}
                    onClick={() => decide("reject")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-sm font-bold disabled:opacity-60 transition-all"
                  >
                    <XCircle size={15} /> Reject
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => decide("approve")}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Approve
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-500">This duplicate was already reviewed.</p>
            )}

            {/* Approval history */}
            {history.length > 0 && (
              <div>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Approval history</p>
                <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl">
                  {history.map((h, i) => (
                    <li key={h._id || i} className="px-4 py-2.5 text-xs flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-bold capitalize text-[#11253e]">{h.action}</span>
                        {h.comment && <span className="text-gray-500"> — {h.comment}</span>}
                      </div>
                      <span className="text-gray-400 whitespace-nowrap">{h.byName || "—"} · {formatDateTime(h.at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
