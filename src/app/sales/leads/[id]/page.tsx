"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Mail,
  Phone,
  Globe,
  MapPin,
  Building2,
  DollarSign,
  CalendarClock,
  Pencil,
  Save,
  X,
  Plus,
  CheckCircle2,
  Activity,
  AlertCircle,
  Check,
  XCircle,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLead,
  LEAD_STATUSES,
  LEAD_SOURCES,
  LEAD_PRIORITIES,
  LeadStatus,
  SalesLeadActivity,
  isTerminalStatus,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDateInput,
} from "@/lib/salesApi";
import { LeadStatusBadge, LeadPriorityBadge, DuplicateLeadBadge } from "@/components/sales/SalesBadges";

export default function SalesLeadDetailPage() {
  const params = useParams();
  const leadId = params?.id as string;

  const [lead, setLead] = useState<SalesLead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    leadName: "",
    contactPersonName: "",
    email: "",
    phone: "",
    companyName: "",
    location: "",
    website: "",
    serviceInterestedIn: "",
    leadSource: "Website",
    industry: "",
    estimatedDealValue: 0,
    priority: "Medium",
    description: "",
    nextFollowUpDate: "",
    notes: "",
  });

  // Status update
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [pendingStatus, setPendingStatus] = useState<LeadStatus | null>(null);
  const [activities, setActivities] = useState<SalesLeadActivity[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Follow-up / activity form
  const [actForm, setActForm] = useState({
    type: "follow_up_note" as "follow_up_note" | "follow_up_scheduled" | "follow_up_completed",
    title: "",
    description: "",
    nextFollowUpDate: "",
    markCompleted: false,
    newStatus: "",
  });
  const [addingActivity, setAddingActivity] = useState(false);

  const loadLead = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setError("");
    try {
      const { ok, data } = await salesApi.getLeadById(leadId);
      if (ok && data.success) {
        setLead(data.lead);
        setActivities(data.activities || []);
        setEditForm({
          leadName: data.lead.leadName || "",
          contactPersonName: data.lead.contactPersonName || "",
          email: data.lead.email || "",
          phone: data.lead.phone || "",
          companyName: data.lead.companyName || "",
          location: data.lead.location || "",
          website: data.lead.website || "",
          serviceInterestedIn: data.lead.serviceInterestedIn || "",
          leadSource: data.lead.leadSource || "Website",
          industry: data.lead.industry || "",
          estimatedDealValue: data.lead.estimatedDealValue ?? 0,
          priority: data.lead.priority || "Medium",
          description: data.lead.description || "",
          nextFollowUpDate: formatDateInput(data.lead.nextFollowUpDate),
          notes: data.lead.notes || "",
        });
      } else {
        setError(data.message || "Unable to load lead details.");
      }
    } catch {
      setError("Network error loading lead.");
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    loadLead();
  }, [loadLead]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { ok, data } = await salesApi.updateLead(leadId, {
        ...editForm,
        estimatedDealValue: Number(editForm.estimatedDealValue || 0),
        nextFollowUpDate: editForm.nextFollowUpDate || null,
      });
      if (ok && data.success) {
        toast.success("Lead updated successfully.");
        setEditing(false);
        await loadLead();
      } else {
        toast.error(data.message || "Failed to update lead.");
      }
    } catch {
      toast.error("Network error updating lead.");
    } finally {
      setSaving(false);
    }
  };

  // Converted / Not Converted are final: ask for confirmation first.
  const requestStatusChange = (newSt: LeadStatus) => {
    if (!lead || newSt === lead.status || isTerminalStatus(lead.status) || (!!lead.duplicateStatus && ["pending", "rejected", "superseded"].includes(lead.duplicateStatus))) return;
    if (isTerminalStatus(newSt)) {
      setPendingStatus(newSt);
      return;
    }
    handleStatusUpdate(newSt);
  };

  const handleStatusUpdate = async (newSt: LeadStatus) => {
    if (!lead || newSt === lead.status || isTerminalStatus(lead.status)) return;
    setStatusUpdating(true);
    try {
      const { ok, data } = await salesApi.updateLeadStatus(leadId, {
        status: newSt,
        note: statusNote.trim() || undefined,
      });
      if (ok && data.success) {
        toast.success(`Status updated to ${newSt}`);
        setStatusNote("");
        setPendingStatus(null);
        await loadLead();
      } else {
        toast.error(data.message || "Failed to update status.");
      }
    } catch {
      toast.error("Network error updating status.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.description.trim()) {
      toast.error("Please enter a follow-up note or activity description.");
      return;
    }
    if (
      isTerminalStatus(actForm.newStatus) &&
      !window.confirm(`Mark this lead as ${actForm.newStatus}? This is a final status and only an Admin can reopen it.`)
    ) {
      return;
    }
    setAddingActivity(true);
    try {
      const { ok, data } = await salesApi.addLeadActivity(leadId, {
        type: actForm.type,
        title: actForm.title.trim() || undefined,
        description: actForm.description.trim(),
        nextFollowUpDate: actForm.nextFollowUpDate || undefined,
        markCompleted: actForm.markCompleted || actForm.type === "follow_up_completed",
        newStatus: (actForm.newStatus || undefined) as LeadStatus | undefined,
      });
      if (ok && data.success) {
        toast.success("Activity recorded.");
        setActForm({
          type: "follow_up_note",
          title: "",
          description: "",
          nextFollowUpDate: "",
          markCompleted: false,
          newStatus: "",
        });
        await loadLead();
      } else {
        toast.error(data.message || "Failed to record activity.");
      }
    } catch {
      toast.error("Network error recording activity.");
    } finally {
      setAddingActivity(false);
    }
  };

  const inputClass =
    "w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] focus:outline-none focus:border-[#f99d1c] focus:bg-white transition-all";
  const labelClass = "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1";

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="w-8 h-8 text-[#f99d1c] animate-spin" />
        <p className="text-sm text-gray-500 font-medium">Loading lead details…</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="max-w-xl mx-auto mt-10 bg-red-50 border border-red-200 rounded-3xl p-8 text-center">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-red-800">{error || "Lead not found"}</h2>
        <Link href="/sales/leads" className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#11253e] text-white rounded-xl text-sm font-bold">
          <ArrowLeft size={15} /> Back to My Leads
        </Link>
      </div>
    );
  }

  const currentStepIdx = LEAD_STATUSES.indexOf(lead.status);
  const dupState = lead.duplicateStatus || "none";
  const isDupLocked = dupState === "pending" || dupState === "rejected" || dupState === "superseded";
  const isClosed = isTerminalStatus(lead.status) || isDupLocked;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link href="/sales/leads" className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#11253e] mb-2">
            <ArrowLeft size={14} /> Back to My Leads
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">{lead.leadName}</h1>
            <LeadStatusBadge status={lead.status} />
            <LeadPriorityBadge priority={lead.priority} />
            <DuplicateLeadBadge state={dupState} />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Created {formatDate(lead.createdAt)} · Last updated {formatDateTime(lead.updatedAt)}
          </p>
        </div>
        <button
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-[#11253e] text-sm font-bold transition-all shadow-sm"
        >
          {editing ? <><X size={16} /> Cancel Edit</> : <><Pencil size={15} /> Edit Lead</>}
        </button>
      </div>

      {(dupState === "rejected" || dupState === "superseded") && (
        <div className="bg-gray-100 border border-gray-300 rounded-2xl px-5 py-4 text-sm text-gray-700">
          <p className="font-bold text-[#11253e]">
            {dupState === "superseded" ? "Inactive — replaced by an approved duplicate" : "Inactive — duplicate rejected"}
          </p>
          <p className="mt-1">{lead.inactiveReason || "This lead is no longer active."}</p>
        </div>
      )}

      {/* Pipeline Stages Stepper */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Pipeline Stages</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {dupState === "pending"
                ? "Duplicate lead — waiting for Admin approval. You can move it once it is approved."
                : dupState === "rejected" || dupState === "superseded"
                ? "This lead is inactive. See the reason below."
                : isClosed
                ? `This lead is closed as ${lead.status}. Only an Admin can reopen it.`
                : `Stage ${Math.max(1, currentStepIdx + 1)} of ${LEAD_STATUSES.length} · Click a stage to move the lead`}
            </p>
          </div>
        </div>

        {/* Connected Stage Progress Bar */}
        {(() => {
          const stages: readonly LeadStatus[] = LEAD_STATUSES;
          const activeStageIdx = stages.indexOf(lead.status);
          const isLost = lead.status === "Not Converted";
          const progressPct = activeStageIdx > 0 ? (activeStageIdx / (stages.length - 1)) * 100 : 0;

          return (
            <div className="overflow-x-auto pb-1">
              <div className="relative min-w-[560px] pt-1">
                {/* Connector Track */}
                <div className="absolute top-5 left-[10%] right-[10%] h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isLost ? "bg-gradient-to-r from-emerald-500 to-rose-500" : "bg-gradient-to-r from-emerald-500 to-[#f99d1c]"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Stage Nodes */}
                <div className="relative grid grid-cols-5 gap-2">
                  {stages.map((st, idx) => {
                    const isActive = lead.status === st;
                    const isCompleted = activeStageIdx > idx && !(isLost && st === "Converted");
                    const isConvertedActive = isActive && st === "Converted";
                    const isLostActive = isActive && st === "Not Converted";

                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={statusUpdating || isClosed}
                        onClick={() => requestStatusChange(st)}
                        className={`flex flex-col items-center group focus:outline-none disabled:opacity-60 ${isClosed ? "cursor-default" : ""}`}
                      >
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold border-2 transition-all ${
                            isConvertedActive
                              ? "bg-emerald-600 border-emerald-600 text-white ring-4 ring-emerald-500/20 shadow-sm"
                              : isLostActive
                              ? "bg-rose-600 border-rose-600 text-white ring-4 ring-rose-500/20 shadow-sm"
                              : isActive
                              ? "bg-[#f99d1c] border-[#f99d1c] text-white ring-4 ring-[#f99d1c]/20 shadow-sm scale-105"
                              : isCompleted
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : st === "Not Converted"
                              ? "bg-white border-gray-200 text-gray-400 group-hover:border-rose-400 group-hover:text-rose-600"
                              : "bg-white border-gray-200 text-gray-400 group-hover:border-[#f99d1c] group-hover:text-[#11253e]"
                          }`}
                        >
                          {isLostActive ? (
                            <XCircle size={16} strokeWidth={3} />
                          ) : isCompleted || isConvertedActive ? (
                            <Check size={15} strokeWidth={3} />
                          ) : (
                            idx + 1
                          )}
                        </div>
                        <span
                          className={`mt-2 text-[11px] font-bold text-center leading-tight transition-colors ${
                            isActive
                              ? isConvertedActive
                                ? "text-emerald-700"
                                : isLostActive
                                ? "text-rose-700"
                                : "text-[#f99d1c]"
                              : isCompleted
                              ? "text-[#11253e]"
                              : "text-gray-400 group-hover:text-[#11253e]"
                          }`}
                        >
                          {st}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="pt-1 border-t border-gray-100">
          <input
            type="text"
            value={statusNote}
            onChange={(e) => setStatusNote(e.target.value)}
            disabled={isClosed}
            placeholder={isClosed ? "This lead is closed." : "Optional note to attach when clicking a stage…"}
            className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-[#11253e] focus:outline-none focus:border-[#f99d1c] focus:bg-white transition-all disabled:opacity-60"
          />
        </div>
      </div>

      {/* Confirm Converted / Not Converted */}
      {pendingStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  pendingStatus === "Converted" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                }`}
              >
                {pendingStatus === "Converted" ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              </div>
              <div>
                <h3 className="text-base font-bold text-[#11253e]">Mark “{lead.leadName}” as {pendingStatus}?</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {pendingStatus} is a final status. The lead will be closed and you will not be able to move it again.
                  Only an Admin can reopen it.
                </p>
              </div>
            </div>
            <div>
              <label className={labelClass}>Note (optional)</label>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder={pendingStatus === "Converted" ? "e.g., Contract signed" : "e.g., Client chose another vendor"}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={statusUpdating}
                onClick={() => setPendingStatus(null)}
                className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusUpdating}
                onClick={() => handleStatusUpdate(pendingStatus)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-60 ${
                  pendingStatus === "Converted" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {statusUpdating && <Loader2 size={15} className="animate-spin" />}
                Yes, mark {pendingStatus}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="space-y-6">
        <div className="space-y-6">
          {editing ? (
            <form onSubmit={handleSaveEdit} className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-4">
              <h2 className="font-bold text-[#11253e] text-base pb-3 border-b border-gray-100">Edit Lead Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Lead Name *</label>
                  <input required className={inputClass} value={editForm.leadName} onChange={(e) => setEditForm({ ...editForm, leadName: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Contact Person</label>
                  <input className={inputClass} value={editForm.contactPersonName} onChange={(e) => setEditForm({ ...editForm, contactPersonName: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Email *</label>
                  <input required type="email" className={inputClass} value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Phone</label>
                  <input className={inputClass} value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Company Name</label>
                  <input className={inputClass} value={editForm.companyName} onChange={(e) => setEditForm({ ...editForm, companyName: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Location</label>
                  <input className={inputClass} value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Website</label>
                  <input className={inputClass} value={editForm.website} onChange={(e) => setEditForm({ ...editForm, website: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Service / Product</label>
                  <input className={inputClass} value={editForm.serviceInterestedIn} onChange={(e) => setEditForm({ ...editForm, serviceInterestedIn: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Lead Source</label>
                  <select className={inputClass} value={editForm.leadSource} onChange={(e) => setEditForm({ ...editForm, leadSource: e.target.value })}>
                    {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Industry</label>
                  <input className={inputClass} value={editForm.industry} onChange={(e) => setEditForm({ ...editForm, industry: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Estimated Deal Value</label>
                  <input type="number" min="0" className={inputClass} value={editForm.estimatedDealValue} onChange={(e) => setEditForm({ ...editForm, estimatedDealValue: Number(e.target.value) })} />
                </div>
                <div>
                  <label className={labelClass}>Priority</label>
                  <select className={inputClass} value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}>
                    {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Next Follow-up Date</label>
                  <input type="date" className={inputClass} value={editForm.nextFollowUpDate} onChange={(e) => setEditForm({ ...editForm, nextFollowUpDate: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Description / Requirements</label>
                  <textarea rows={3} className={inputClass} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Notes</label>
                  <textarea rows={3} className={inputClass} value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditing(false)} className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-bold disabled:opacity-60">
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InfoItem icon={<Mail size={15} />} label="Email Address" value={lead.email} />
                <InfoItem icon={<Phone size={15} />} label="Phone Number" value={lead.phone || "—"} />
                <InfoItem icon={<Building2 size={15} />} label="Company & Contact" value={[lead.companyName, lead.contactPersonName].filter(Boolean).join(" · ") || "—"} />
                <InfoItem icon={<MapPin size={15} />} label="Location" value={lead.location || "—"} />
                <InfoItem icon={<Globe size={15} />} label="Website" value={lead.website || "—"} />
                <InfoItem icon={<DollarSign size={15} />} label="Estimated Deal Value" value={formatCurrency(lead.estimatedDealValue)} highlight />
                <InfoItem icon={<CalendarClock size={15} />} label="Next Follow-up" value={lead.nextFollowUpDate ? formatDate(lead.nextFollowUpDate) : "Not scheduled"} />
                <InfoItem
                  icon={<Activity size={15} />}
                  label="Source / Industry"
                  value={[(lead.leadSource as string) === "Manual" ? "Sales Sourced" : lead.leadSource, lead.industry].filter(Boolean).join(" · ") || "—"}
                />
              </div>

              {lead.serviceInterestedIn && (
                <div className="pt-4 border-t border-gray-100">
                  <p className={labelClass}>Service / Product Interested In</p>
                  <p className="text-sm font-semibold text-[#11253e] mt-1">{lead.serviceInterestedIn}</p>
                </div>
              )}

              {lead.description && (
                <div className="pt-4 border-t border-gray-100">
                  <p className={labelClass}>Description / Requirements</p>
                  <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{lead.description}</p>
                </div>
              )}

              {lead.notes && (
                <div className="pt-4 border-t border-gray-100">
                  <p className={labelClass}>Notes</p>
                  <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{lead.notes}</p>
                </div>
              )}
            </div>
          )}

          {/* Add Follow-up / Activity Card */}
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-[#11253e] text-sm mb-4 flex items-center gap-2">
              <Plus size={17} className="text-[#f99d1c]" /> Log Follow-up / Activity
            </h2>
            <form onSubmit={handleAddActivity} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelClass}>Activity Type</label>
                  <select
                    className={inputClass}
                    value={actForm.type}
                    onChange={(e) =>
                      setActForm({
                        ...actForm,
                        type: e.target.value as "follow_up_note" | "follow_up_scheduled" | "follow_up_completed",
                      })
                    }
                  >
                    <option value="follow_up_note">Follow-up Note</option>
                    <option value="follow_up_scheduled">Schedule Follow-up</option>
                    <option value="follow_up_completed">Complete Follow-up</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Next Follow-up Date</label>
                  <input
                    type="date"
                    className={inputClass}
                    value={actForm.nextFollowUpDate}
                    onChange={(e) => setActForm({ ...actForm, nextFollowUpDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelClass}>Update Status (Optional)</label>
                  <select
                    className={inputClass}
                    value={actForm.newStatus}
                    disabled={isClosed}
                    onChange={(e) => setActForm({ ...actForm, newStatus: e.target.value })}
                  >
                    <option value="">Keep current ({lead.status})</option>
                    {LEAD_STATUSES.filter((st) => st !== lead.status).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className={labelClass}>Title (Optional)</label>
                <input
                  type="text"
                  className={inputClass}
                  value={actForm.title}
                  onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                  placeholder="e.g., Discovery call summary"
                />
              </div>
              <div>
                <label className={labelClass}>Note / Description *</label>
                <textarea
                  rows={3}
                  required
                  className={inputClass}
                  value={actForm.description}
                  onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
                  placeholder="Write call notes, client feedback, or next action items…"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={actForm.markCompleted || actForm.type === "follow_up_completed"}
                    disabled={actForm.type === "follow_up_completed"}
                    onChange={(e) => setActForm({ ...actForm, markCompleted: e.target.checked })}
                    className="accent-emerald-600"
                  />
                  Mark current follow-up as completed
                </label>
                <button
                  type="submit"
                  disabled={addingActivity}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-bold disabled:opacity-60"
                >
                  {addingActivity ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                  Record Activity
                </button>
              </div>
            </form>
          </div>

          {/* Activity & Status History (compact, scrollable, collapsed by default) */}
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm">
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-6 py-4 text-left"
            >
              <span className="font-bold text-[#11253e] text-sm flex items-center gap-2">
                <Activity size={17} className="text-[#f99d1c]" /> Activity &amp; Status History
                <span className="text-[11px] font-semibold text-gray-400">({activities.length})</span>
              </span>
              <ChevronDown size={16} className={`text-gray-400 transition-transform ${historyOpen ? "rotate-180" : ""}`} />
            </button>
            {historyOpen && (
              <div className="px-6 pb-5 border-t border-gray-100">
                {activities.length === 0 ? (
                  <p className="text-xs text-gray-400 pt-4">No activity recorded yet.</p>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                    {activities.map((a) => (
                      <li key={a._id} className="py-2.5 flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#11253e] truncate">{a.title}</p>
                          {a.description && a.description !== a.title && !a.description.startsWith("Status changed from") && (
                            <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{a.description}</p>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-400 whitespace-nowrap">
                          {(typeof a.employeeId === "object" && a.employeeId?.name) || a.employeeName || "—"} · {formatDateTime(a.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className="p-3.5 rounded-xl bg-gray-50/70 border border-gray-100">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
        <span className="text-[#f99d1c]">{icon}</span>
        {label}
      </div>
      <p className={`text-sm mt-1 truncate ${highlight ? "font-extrabold text-emerald-700" : "font-semibold text-[#11253e]"}`}>
        {value}
      </p>
    </div>
  );
}
