"use client";

import {
  STATUS_BADGE_STYLES,
  PRIORITY_BADGE_STYLES,
  ACTIVITY_TYPE_LABELS,
} from "@/lib/salesApi";

export function LeadStatusBadge({ status }: { status?: string }) {
  const label = status || "New";
  const cls = STATUS_BADGE_STYLES[label] || "bg-gray-50 text-gray-700 border-gray-200";
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function DuplicateLeadBadge({ state }: { state?: string }) {
  if (!state || state === "none") return null;
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "Duplicate Pending", cls: "bg-amber-100 text-amber-800 border-amber-300 animate-pulse" },
    approved: { label: "Duplicate Approved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    rejected: { label: "Duplicate Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200" },
    superseded: { label: "Inactive · Replaced", cls: "bg-gray-100 text-gray-600 border-gray-300" },
  };
  const m = map[state];
  if (!m) return null;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border whitespace-nowrap ${m.cls}`}>
      {m.label}
    </span>
  );
}

export function LeadPriorityBadge({ priority }: { priority?: string }) {
  const label = priority || "Medium";
  const cls = PRIORITY_BADGE_STYLES[label] || "bg-gray-50 text-gray-600 border-gray-200";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function AccountStatusBadge({ status }: { status?: string }) {
  const s = (status || "active").toLowerCase();
  const cls =
    s === "active"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : s === "pending" || s === "invited"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-gray-100 text-gray-500 border-gray-200";
  const label = s === "invited" || s === "pending" ? "Pending" : s.charAt(0).toUpperCase() + s.slice(1);
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          s === "active" ? "bg-emerald-500" : s === "pending" || s === "invited" ? "bg-amber-500" : "bg-gray-400"
        }`}
      />
      {label}
    </span>
  );
}

export function ActivityTypeBadge({ type }: { type: string }) {
  const label = ACTIVITY_TYPE_LABELS[type] || type.replace(/_/g, " ");
  const cls =
    type === "status_change"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : type === "lead_reopened" || type === "duplicate_submitted"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : type === "lead_created"
      ? "bg-sky-50 text-sky-700 border-sky-200"
      : type === "follow_up_completed"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : type === "follow_up_scheduled"
      ? "bg-orange-50 text-orange-700 border-orange-200"
      : type === "ownership_changed" || type === "lead_merged"
      ? "bg-purple-50 text-purple-700 border-purple-200"
      : "bg-gray-50 text-gray-700 border-gray-200";

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function DuplicateStatusBadge({ status }: { status: string }) {
  const cls =
    status === "pending"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : status === "merged"
      ? "bg-purple-50 text-purple-700 border-purple-200"
      : status === "reassigned"
      ? "bg-blue-50 text-blue-700 border-blue-200"
      : status === "retained"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : "bg-rose-50 text-rose-700 border-rose-200";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}>
      {status}
    </span>
  );
}
