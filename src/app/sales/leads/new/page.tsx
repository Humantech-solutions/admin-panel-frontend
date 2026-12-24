"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  Send,
  X,
  Building2,
  Briefcase,
  ClipboardList,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  LEAD_SOURCES,
  LEAD_PRIORITIES,
  OPEN_STATUSES,
  DuplicatePreview,
  DuplicateLeadRequest,
  formatDate,
} from "@/lib/salesApi";
import { LeadStatusBadge, DuplicateStatusBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";

export default function AddNewLeadPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [form, setForm] = useState({
    leadName: "",
    contactPersonName: "",
    email: "",
    phone: "",
    companyName: "",
    location: "",
    website: "",
    serviceInterestedIn: "",
    leadSource: "Sales Sourced",
    industry: "",
    estimatedDealValue: "",
    priority: "Medium",
    description: "",
    status: "New",
    nextFollowUpDate: "",
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [showDupConfirm, setShowDupConfirm] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [duplicateLead, setDuplicateLead] = useState<DuplicatePreview | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestType, setRequestType] = useState<"ownership_request" | "duplicate_review">("ownership_request");
  const [requestReason, setRequestReason] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [myRequests, setMyRequests] = useState<DuplicateLeadRequest[]>([]);

  const fetchMyRequests = useCallback(async () => {
    try {
      const { ok, data } = await salesApi.getMyDuplicateRequests();
      if (ok && data.success) setMyRequests(data.requests || []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchMyRequests();
  }, [fetchMyRequests]);

  const runDuplicateCheck = useCallback(async (emailVal: string, phoneVal: string) => {
    const cleanEmail = emailVal.trim();
    const digits = phoneVal.replace(/\D/g, "");
    if (!cleanEmail && digits.length < 7) {
      setDuplicateLead(null);
      return;
    }
    setCheckingDup(true);
    try {
      const { ok, data } = await salesApi.checkDuplicate({
        email: cleanEmail || undefined,
        phone: digits.length >= 7 ? phoneVal.trim() : undefined,
      });
      if (ok && data.success && data.exists && data.existingLead) {
        setDuplicateLead(data.existingLead);
      } else {
        setDuplicateLead(null);
      }
    } catch {
      // Silent network fail during live check
    } finally {
      setCheckingDup(false);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent, allowDuplicate = false) => {
    e.preventDefault();
    if (!form.leadName.trim()) {
      toast.error("Lead Name / Company Name is required.");
      return;
    }
    if (!form.email.trim()) {
      toast.error("Email Address is required.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        estimatedDealValue: form.estimatedDealValue ? Number(form.estimatedDealValue) : 0,
        nextFollowUpDate: form.nextFollowUpDate || null,
        ...(allowDuplicate ? { allowDuplicate: true } : {}),
      };
      const { ok, status, data } = await salesApi.createLead(payload);
      if (ok && data.success && data.lead) {
        setShowDupConfirm(false);
        toast.success(
          data.duplicatePending ? "Saved as Duplicate Pending. Sent to Admin for approval." : "Lead created and assigned to you!"
        );
        router.push(`/sales/leads/${data.lead._id}`);
      } else if (status === 409 && data.duplicate && data.existingLead) {
        setDuplicateLead(data.existingLead);
        setShowDupConfirm(true);
      } else {
        toast.error(data.message || "Failed to create lead.");
      }
    } catch {
      toast.error("Network error creating lead.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicateRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duplicateLead) return;
    setSubmittingRequest(true);
    try {
      const { ok, data } = await salesApi.createDuplicateRequest({
        existingLeadId: duplicateLead._id,
        submittedData: {
          ...form,
          estimatedDealValue: form.estimatedDealValue ? Number(form.estimatedDealValue) : 0,
        },
        reason: requestReason.trim() || "Encountered duplicate lead while adding a new prospect.",
        requestType,
      });
      if (ok && data.success) {
        toast.success("Review request submitted to Admin!");
        setShowRequestModal(false);
        setRequestReason("");
        fetchMyRequests();
      } else {
        toast.error(data.message || "Failed to submit review request.");
      }
    } catch {
      toast.error("Network error submitting request.");
    } finally {
      setSubmittingRequest(false);
    }
  };

  const inputClass =
    "w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-[#11253e] placeholder-gray-400 focus:outline-none focus:border-[#f99d1c] focus:bg-white focus:ring-2 focus:ring-[#f99d1c]/15 transition-all";
  const labelClass = "block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5";

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/sales/leads"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#11253e] mb-2"
          >
            <ArrowLeft size={14} /> Back to My Leads
          </Link>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Add New Lead</h1>
          <p className="text-gray-500 text-sm mt-1">
            You will automatically be assigned as the owner of this lead.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <ShieldCheck size={16} className="text-emerald-600" />
          Owner: <strong className="ml-0.5">{user?.name || user?.email}</strong>
        </div>
      </div>

      {/* Duplicate Warning Banner */}
      {duplicateLead && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 space-y-3 animate-in fade-in">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-700 shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-bold text-amber-900">
                Duplicate Lead Detected
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                {duplicateLead.isOwnLead
                  ? "You already own a lead matching this email address or phone number."
                  : "A lead with this email address or phone number already exists in your company. To avoid duplicate records, you cannot create a second copy directly."}
              </p>

              <div className="mt-3 bg-white/90 border border-amber-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Lead Name</span>
                  <p className="font-bold text-[#11253e]">{duplicateLead.leadName}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Company</span>
                  <p className="font-semibold text-gray-700">{duplicateLead.companyName || "—"}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Status</span>
                  <div className="mt-0.5"><LeadStatusBadge status={duplicateLead.status} /></div>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Email</span>
                  <p className="font-medium text-gray-700 truncate">{duplicateLead.email}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Phone</span>
                  <p className="font-medium text-gray-700">{duplicateLead.phone || "—"}</p>
                </div>
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px]">Created Date</span>
                  <p className="font-medium text-gray-700">{formatDate(duplicateLead.createdAt)}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {duplicateLead.isOwnLead ? (
                  <Link
                    href={`/sales/leads/${duplicateLead._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#11253e] hover:bg-[#1a385c] text-white text-xs font-bold transition-all"
                  >
                    Open Existing Lead
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowRequestModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-bold shadow-sm transition-all"
                  >
                    <Send size={13} />
                    Request Ownership / Assignment Review
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Information */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600"><Building2 size={18} /></div>
            <div>
              <h2 className="font-bold text-[#11253e] text-sm">Basic Information</h2>
              <p className="text-xs text-gray-400">Primary contact and company details</p>
            </div>
            {checkingDup && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-amber-600 font-semibold">
                <Loader2 size={13} className="animate-spin" /> Checking duplicates…
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Lead Name / Company Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                value={form.leadName}
                onChange={(e) => setForm({ ...form, leadName: e.target.value })}
                placeholder="e.g., Acme Corp Expansion"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Contact Person Name</label>
              <input
                type="text"
                value={form.contactPersonName}
                onChange={(e) => setForm({ ...form, contactPersonName: e.target.value })}
                placeholder="e.g., Priya Sharma"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Email Address <span className="text-red-500">*</span></label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                onBlur={() => runDuplicateCheck(form.email, form.phone)}
                placeholder="e.g., priya@acme.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                onBlur={() => runDuplicateCheck(form.email, form.phone)}
                placeholder="e.g., +1 555 234 5678"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Company Name</label>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="e.g., Acme Technologies"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Bengaluru, India"
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Website</label>
              <input
                type="text"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="e.g., https://acme.com"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Business Information */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="p-2 rounded-xl bg-orange-50 text-[#f99d1c]"><Briefcase size={18} /></div>
            <div>
              <h2 className="font-bold text-[#11253e] text-sm">Business Information</h2>
              <p className="text-xs text-gray-400">Opportunity scope, source, and estimated value</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Service / Product Interested In</label>
              <input
                type="text"
                value={form.serviceInterestedIn}
                onChange={(e) => setForm({ ...form, serviceInterestedIn: e.target.value })}
                placeholder="e.g., Cloud Migration, CRM Suite"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Lead Source</label>
              <select
                value={form.leadSource}
                onChange={(e) => setForm({ ...form, leadSource: e.target.value })}
                className={inputClass}
              >
                {LEAD_SOURCES.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Industry</label>
              <input
                type="text"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="e.g., FinTech, Healthcare, Retail"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Estimated Deal Value (USD)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.estimatedDealValue}
                onChange={(e) => setForm({ ...form, estimatedDealValue: e.target.value })}
                placeholder="e.g., 15000"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Lead Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={inputClass}
              >
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Description / Requirements</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Summarize client requirements, goals, or project scope…"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Section 3: Sales Information */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600"><ClipboardList size={18} /></div>
            <div>
              <h2 className="font-bold text-[#11253e] text-sm">Sales Information</h2>
              <p className="text-xs text-gray-400">Pipeline status, next follow-up, and initial notes</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Lead Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputClass}
              >
                {OPEN_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Next Follow-up Date</label>
              <input
                type="date"
                value={form.nextFollowUpDate}
                onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Notes</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any call notes, context, or next steps…"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
          <Link
            href="/sales/leads"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm text-center transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold text-sm shadow-lg shadow-[#f99d1c]/25 transition-all disabled:opacity-60"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {submitting ? "Creating Lead…" : "Create Lead"}
          </button>
        </div>
      </form>

      {/* My Submitted Duplicate / Ownership Review Requests */}
      {myRequests.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
            <Clock size={17} className="text-[#f99d1c]" />
            <h2 className="font-bold text-[#11253e] text-sm">My Ownership / Duplicate Review Requests</h2>
          </div>
          <div className="divide-y divide-gray-50">
            {myRequests.map((req) => {
              const existing = typeof req.existingLeadId === "object" ? req.existingLeadId : null;
              return (
                <div key={req._id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#11253e]">
                      {existing?.leadName || "Existing Lead"} <span className="text-gray-400 font-normal">({existing?.email || "—"})</span>
                    </p>
                    <p className="text-gray-500 mt-0.5">{req.reason}</p>
                    {req.adminNotes && (
                      <p className="text-purple-700 font-medium mt-1">Admin Note: {req.adminNotes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-gray-400">{formatDate(req.createdAt)}</span>
                    <DuplicateStatusBadge status={req.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Duplicate confirmation popup */}
      {showDupConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#11253e]">Duplicate lead found</h3>
                <p className="text-sm text-gray-600 mt-1">A lead with these details already exists. Do you want to continue?</p>
                <p className="text-xs text-gray-400 mt-2">
                  If you continue, the new lead is saved as <strong>Duplicate Pending</strong> and sent to an Admin for approval.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowDupConfirm(false)}
                className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-bold disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#f99d1c] hover:bg-[#e88f10] text-white text-sm font-bold disabled:opacity-60"
              >
                {submitting && <Loader2 size={15} className="animate-spin" />}
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Request Ownership / Review Modal */}
      {showRequestModal && duplicateLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#11253e]">Request Assignment Review</h2>
              <button onClick={() => setShowRequestModal(false)} className="text-gray-400 hover:text-[#11253e]">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleDuplicateRequestSubmit} className="p-6 space-y-4">
              <p className="text-xs text-gray-500">
                Submit a request to Admin regarding <strong className="text-[#11253e]">{duplicateLead.leadName}</strong> ({duplicateLead.email}). Your entered details will be attached for Admin review or merging.
              </p>
              <div>
                <label className={labelClass}>Request Type</label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as "ownership_request" | "duplicate_review")}
                  className={inputClass}
                >
                  <option value="ownership_request">Request Lead Ownership</option>
                  <option value="duplicate_review">Duplicate Record Review / Merge</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Reason / Context</label>
                <textarea
                  rows={3}
                  required
                  value={requestReason}
                  onChange={(e) => setRequestReason(e.target.value)}
                  placeholder="Explain why you are requesting ownership or review (e.g., spoke with this prospect directly)…"
                  className={inputClass}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="flex-1 py-2.5 bg-[#f99d1c] hover:bg-[#e88f10] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submittingRequest ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
