import { API_BASE_URL } from "@/config/api";

export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Follow-up",
  "Converted",
  "Not Converted",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

// Converted / Not Converted are terminal. Only an Admin can reopen them.
export const TERMINAL_STATUSES: readonly LeadStatus[] = ["Converted", "Not Converted"];
export const OPEN_STATUSES: readonly LeadStatus[] = ["New", "Contacted", "Follow-up"];
export const isTerminalStatus = (status?: string | null): boolean =>
  TERMINAL_STATUSES.includes(status as LeadStatus);

export const LEAD_SOURCES = [
  "Sales Sourced",
  "Website",
  "LinkedIn",
  "Referral",
  "Cold Calling",
  "Other",
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_PRIORITIES = ["Low", "Medium", "High"] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export interface PopulatedUser {
  _id: string;
  name: string;
  email: string;
  role?: string;
  status?: string;
}

// Separate from the 5-stage pipeline status.
export type DuplicateState = "none" | "pending" | "approved" | "rejected" | "superseded";

export interface DuplicateApprovalEntry {
  _id?: string;
  action: "submitted" | "approved" | "rejected";
  byName?: string;
  comment?: string;
  at: string;
}

export interface SalesLead {
  _id: string;
  companyId: string | { _id: string; name: string; slug: string };
  createdBy: string | PopulatedUser;
  assignedTo: string | PopulatedUser;
  leadName: string;
  contactPersonName?: string;
  email: string;
  phone?: string;
  companyName?: string;
  location?: string;
  website?: string;
  serviceInterestedIn?: string;
  leadSource: LeadSource;
  industry?: string;
  estimatedDealValue: number;
  priority: LeadPriority;
  description?: string;
  status: LeadStatus;
  nextFollowUpDate?: string | null;
  lastContactedAt?: string | null;
  convertedAt?: string | null;
  notes?: string;
  isArchived?: boolean;
  duplicateStatus?: DuplicateState;
  inactiveReason?: string;
  duplicateOfLeadId?: string | SalesLead | null;
  duplicateApprovalHistory?: DuplicateApprovalEntry[];
  mergedInto?: string | null;
  mergedFromIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SalesLeadActivity {
  _id: string;
  companyId: string;
  leadId: string | { _id: string; leadName: string; companyName?: string; status?: string; email?: string; phone?: string };
  employeeId: string | PopulatedUser;
  employeeName?: string;
  type:
    | "lead_created"
    | "status_change"
    | "lead_reopened"
    | "duplicate_submitted"
    | "duplicate_approved"
    | "duplicate_rejected"
    | "follow_up_note"
    | "follow_up_scheduled"
    | "follow_up_completed"
    | "lead_updated"
    | "ownership_changed"
    | "ownership_requested"
    | "lead_merged";
  title: string;
  description?: string;
  previousStatus?: string | null;
  newStatus?: string | null;
  followUpDate?: string | null;
  followUpCompleted?: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface DuplicatePreview {
  _id: string;
  leadName: string;
  companyName?: string;
  contactPersonName?: string;
  email: string;
  phone?: string;
  status: LeadStatus;
  createdAt: string;
  isOwnLead?: boolean;
  location?: string;
  serviceInterestedIn?: string;
  assignedTo?: PopulatedUser;
  createdBy?: PopulatedUser;
}

export interface DuplicateLeadRequest {
  _id: string;
  companyId: string;
  existingLeadId: SalesLead | string;
  currentOwnerId: PopulatedUser | string;
  requestedBy: PopulatedUser | string;
  submittedData?: Record<string, unknown>;
  reason?: string;
  requestType: "ownership_request" | "duplicate_review";
  status: "pending" | "retained" | "merged" | "reassigned" | "rejected";
  adminNotes?: string;
  resolvedBy?: PopulatedUser | null;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  contactedLeads: number;
  followUpLeads: number;
  convertedLeads: number;
  notConvertedLeads: number;
  pendingLeads: number;
  conversionRate: number;
  totalPipelineValue: number;
  convertedValue: number;
}

export interface SalesTeamMember {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  department?: string;
  status: "active" | "pending" | "invited" | "inactive";
  companyId?: string;
  createdAt: string;
  lastLoginAt?: string | null;
  totalLeads: number;
  convertedLeads: number;
  notConvertedLeads: number;
  pendingLeads: number;
  estimatedDealValue: number;
  conversionRate: number;
}

export interface PerformanceEmployee {
  employeeId: string;
  name: string;
  email: string;
  status: string;
  createdAt: string;
  totalLeadsCreated: number;
  leadsContacted: number;
  followUpLeads: number;
  followUpsCompleted: number;
  convertedLeads: number;
  notConvertedLeads: number;
  pendingLeads: number;
  conversionRate: number;
  estimatedDealValue: number;
  convertedDealValue: number;
}

export interface PerformanceSummary {
  totalSalesEmployees: number;
  totalLeadsCreated: number;
  leadsContacted: number;
  followUpLeads: number;
  followUpsCompleted: number;
  convertedLeads: number;
  notConvertedLeads: number;
  estimatedDealValue: number;
  convertedDealValue: number;
  overallConversionRate: number;
}

export const STATUS_BADGE_STYLES: Record<string, string> = {
  New: "bg-sky-50 text-sky-700 border-sky-200",
  Contacted: "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Follow-up": "bg-orange-50 text-orange-700 border-orange-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Not Converted": "bg-rose-50 text-rose-700 border-rose-200",
};

export const PRIORITY_BADGE_STYLES: Record<string, string> = {
  Low: "bg-slate-50 text-slate-600 border-slate-200",
  Medium: "bg-amber-50 text-amber-700 border-amber-200",
  High: "bg-red-50 text-red-700 border-red-200",
};

export const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  lead_created: "Lead Created",
  status_change: "Status Change",
  lead_reopened: "Lead Reopened",
  duplicate_submitted: "Duplicate Submitted",
  duplicate_approved: "Duplicate Approved",
  duplicate_rejected: "Duplicate Rejected",
  follow_up_note: "Follow-up Note",
  follow_up_scheduled: "Follow-up Scheduled",
  follow_up_completed: "Follow-up Completed",
  lead_updated: "Lead Updated",
  ownership_changed: "Ownership Changed",
  ownership_requested: "Ownership Requested",
  lead_merged: "Lead Merged",
};

export function formatCurrency(value?: number | null): string {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateInput(dateStr?: string | null): string {
  if (!dateStr) return "";
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? sessionStorage.getItem("adminToken") : "";
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function buildQuery(params: Record<string, string | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function apiFetch<T = Record<string, unknown>>(path: string, options: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });
  let data: T;
  try {
    data = (await res.json()) as T;
  } catch {
    data = { success: false, message: "Unexpected server response." } as T;
  }
  return { ok: res.ok, status: res.status, data };
}

export const salesApi = {
  getDashboardStats: (params: { companyId?: string; employeeId?: string } = {}) =>
    apiFetch<{ success: boolean; stats: DashboardStats; upcomingFollowUps: SalesLead[]; recentActivities: SalesLeadActivity[]; message?: string }>(
      `/api/sales-leads/dashboard-stats${buildQuery(params)}`
    ),

  getLeads: (params: {
    companyId?: string;
    employeeId?: string;
    status?: string;
    priority?: string;
    source?: string;
    search?: string;
    followUp?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) =>
    apiFetch<{ success: boolean; count: number; leads: SalesLead[]; message?: string }>(
      `/api/sales-leads${buildQuery(params)}`
    ),

  getLeadById: (id: string) =>
    apiFetch<{ success: boolean; lead: SalesLead; activities: SalesLeadActivity[]; duplicateOf?: SalesLead | null; message?: string }>(
      `/api/sales-leads/${id}`
    ),

  decideDuplicate: (id: string, payload: { decision: "approve" | "reject"; comment?: string; assignToUserId?: string; status?: LeadStatus }) =>
    apiFetch<{ success: boolean; lead: SalesLead; message?: string }>(
      `/api/sales-leads/${id}/duplicate-decision`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  createLead: (payload: Record<string, unknown>) =>
    apiFetch<{ success: boolean; duplicatePending?: boolean; duplicate?: boolean; existingLead?: DuplicatePreview; lead?: SalesLead; message?: string }>(
      `/api/sales-leads`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  updateLead: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ success: boolean; duplicate?: boolean; existingLead?: DuplicatePreview; lead?: SalesLead; message?: string }>(
      `/api/sales-leads/${id}`,
      { method: "PUT", body: JSON.stringify(payload) }
    ),

  reopenLead: (id: string, payload: { status?: LeadStatus; note: string }) =>
    apiFetch<{ success: boolean; lead: SalesLead; message?: string }>(
      `/api/sales-leads/${id}/reopen`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  updateLeadStatus: (id: string, payload: { status: LeadStatus; note?: string; nextFollowUpDate?: string | null }) =>
    apiFetch<{ success: boolean; lead: SalesLead; message?: string }>(
      `/api/sales-leads/${id}/status`,
      { method: "PATCH", body: JSON.stringify(payload) }
    ),

  addLeadActivity: (
    id: string,
    payload: {
      type?: "follow_up_note" | "follow_up_scheduled" | "follow_up_completed";
      title?: string;
      description: string;
      nextFollowUpDate?: string | null;
      markCompleted?: boolean;
      newStatus?: LeadStatus;
    }
  ) =>
    apiFetch<{ success: boolean; activity: SalesLeadActivity; lead: SalesLead; message?: string }>(
      `/api/sales-leads/${id}/activities`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getMyActivities: (params: { companyId?: string; employeeId?: string; type?: string; dateFrom?: string; dateTo?: string } = {}) =>
    apiFetch<{ success: boolean; count: number; activities: SalesLeadActivity[]; message?: string }>(
      `/api/sales-leads/activities/my${buildQuery(params)}`
    ),

  checkDuplicate: (params: { email?: string; phone?: string; leadName?: string; companyName?: string; excludeLeadId?: string; companyId?: string }) =>
    apiFetch<{ success: boolean; exists: boolean; existingLead: DuplicatePreview | null; message?: string }>(
      `/api/sales-leads/check-duplicate${buildQuery(params)}`
    ),

  createDuplicateRequest: (payload: {
    existingLeadId: string;
    submittedData: Record<string, unknown>;
    reason?: string;
    requestType?: "ownership_request" | "duplicate_review";
    companyId?: string;
  }) =>
    apiFetch<{ success: boolean; request?: DuplicateLeadRequest; message?: string }>(
      `/api/sales-leads/duplicate-requests`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getMyDuplicateRequests: (params: { companyId?: string } = {}) =>
    apiFetch<{ success: boolean; count: number; requests: DuplicateLeadRequest[]; message?: string }>(
      `/api/sales-leads/duplicate-requests/my${buildQuery(params)}`
    ),

  // Admin endpoints
  getAdminDuplicateRequests: (params: { companyId?: string; status?: string } = {}) =>
    apiFetch<{ success: boolean; count: number; requests: DuplicateLeadRequest[]; message?: string }>(
      `/api/sales-leads/duplicate-requests${buildQuery(params)}`
    ),

  resolveDuplicateRequest: (
    id: string,
    payload: { action: "retain" | "merge" | "reassign" | "reject"; assignToUserId?: string; adminNotes?: string }
  ) =>
    apiFetch<{ success: boolean; request?: DuplicateLeadRequest; message?: string }>(
      `/api/sales-leads/duplicate-requests/${id}/resolve`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  mergeLeads: (payload: { sourceLeadId: string; targetLeadId: string; assignToUserId?: string }) =>
    apiFetch<{ success: boolean; lead?: SalesLead; message?: string }>(
      `/api/sales-leads/merge`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getSalesTeam: (params: { companyId?: string } = {}) =>
    apiFetch<{ success: boolean; count: number; team: SalesTeamMember[]; message?: string }>(
      `/api/sales-leads/admin/team${buildQuery(params)}`
    ),

  getSalesPerformance: (params: { companyId?: string; dateFrom?: string; dateTo?: string; employeeId?: string; status?: string } = {}) =>
    apiFetch<{
      success: boolean;
      summary: PerformanceSummary;
      employees: PerformanceEmployee[];
      statusBreakdown: { status: string; count: number; value: number }[];
      sourceBreakdown: { source: string; count: number }[];
      message?: string;
    }>(`/api/sales-leads/admin/performance${buildQuery(params)}`),

  getSalesEmployeeReport: (employeeId: string, params: { dateFrom?: string; dateTo?: string; status?: string } = {}) =>
    apiFetch<{
      success: boolean;
      employee: SalesTeamMember;
      metrics: Omit<PerformanceEmployee, "employeeId" | "name" | "email" | "status" | "createdAt">;
      statusBreakdown: { status: string; count: number }[];
      leads: SalesLead[];
      activities: SalesLeadActivity[];
      message?: string;
    }>(`/api/sales-leads/admin/performance/${employeeId}${buildQuery(params)}`),
};

export const userApi = {
  createUser: (payload: { name: string; email: string; role: string; companyId?: string; phone?: string; department?: string }) =>
    apiFetch<{ success: boolean; user?: Record<string, unknown>; message?: string }>(`/api/users`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateUser: (id: string, payload: { name?: string; email?: string; role?: string; status?: string; phone?: string; department?: string }) =>
    apiFetch<{ success: boolean; user?: Record<string, unknown>; message?: string }>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  resetPassword: (id: string, payload: { newPassword?: string; generateAndSend?: boolean; sendNotification?: boolean }) =>
    apiFetch<{ success: boolean; message?: string }>(`/api/users/${id}/password`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  resendInvite: (id: string) =>
    apiFetch<{ success: boolean; message?: string }>(`/api/users/${id}/resend-invite`, {
      method: "POST",
    }),

  deleteUser: (id: string) =>
    apiFetch<{ success: boolean; message?: string }>(`/api/users/${id}`, {
      method: "DELETE",
    }),

  updateProfile: (payload: { name?: string; phone?: string; department?: string }) =>
    apiFetch<{ success: boolean; user?: { name?: string; phone?: string; department?: string }; message?: string }>(`/api/users/profile`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  changeOwnPassword: (newPassword: string) =>
    apiFetch<{ success: boolean; message?: string }>(`/api/auth/change-password`, {
      method: "POST",
      body: JSON.stringify({ newPassword }),
    }),
};
