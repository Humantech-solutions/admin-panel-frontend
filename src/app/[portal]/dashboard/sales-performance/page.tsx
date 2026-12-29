"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  Users,
  TrendingUp,
  CheckCircle2,
  DollarSign,
  Loader2,
  Filter,
  ShieldAlert,
  FileBarChart,
  X,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { toast } from "sonner";
import {
  salesApi,
  PerformanceSummary,
  PerformanceEmployee,
  SalesLead,
  SalesLeadActivity,
  SalesTeamMember,
  LEAD_STATUSES,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/salesApi";
import { LeadStatusBadge, ActivityTypeBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";
import { useCompanies } from "@/lib/useCompanies";

const PIE_COLORS = ["#0284c7", "#4f46e5", "#f59e0b", "#f97316", "#9333ea", "#ec4899", "#10b981", "#e11d48"];

function SalesPerformanceContent() {
  const { user } = useAuth();
  const { companies } = useCompanies();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get("company") || "";
  const urlEmployeeId = searchParams.get("employeeId") || "all";

  const isSuper = ["superadmin", "super_user"].includes(user?.role || "");
  const isAdmin = ["superadmin", "super_user", "company_admin"].includes(user?.role || "");

  const [selectedCompany, setSelectedCompany] = useState(urlCompany);
  const [employeeFilter, setEmployeeFilter] = useState(urlEmployeeId);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [summary, setSummary] = useState<PerformanceSummary | null>(null);
  const [employees, setEmployees] = useState<PerformanceEmployee[]>([]);
  const [statusBreakdown, setStatusBreakdown] = useState<{ status: string; count: number; value: number }[]>([]);
  const [sourceBreakdown, setSourceBreakdown] = useState<{ source: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  // Individual Employee Report Modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<{
    employee: SalesTeamMember;
    metrics: Omit<PerformanceEmployee, "employeeId" | "name" | "email" | "status" | "createdAt">;
    statusBreakdown: { status: string; count: number }[];
    leads: SalesLead[];
    activities: SalesLeadActivity[];
  } | null>(null);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount = [employeeFilter !== "all", statusFilter !== "all", dateFrom, dateTo].filter(Boolean).length;
  // Only the newest request may update the page, so a slow reply never overwrites newer filters
  const latestRequest = useRef(0);

  const effectiveCompany = selectedCompany || urlCompany || undefined;

  // silent: a background refresh, with no spinner or error pop-up
  const fetchPerformance = useCallback(async (silent = false) => {
    if (!isAdmin) return;
    const requestId = ++latestRequest.current;
    if (!silent) setLoading(true);
    try {
      const { ok, data } = await salesApi.getSalesPerformance({
        companyId: effectiveCompany,
        employeeId: employeeFilter !== "all" ? employeeFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      if (requestId !== latestRequest.current) return;
      if (ok && data.success) {
        setSummary(data.summary);
        setEmployees(data.employees || []);
        setStatusBreakdown(data.statusBreakdown || []);
        setSourceBreakdown(data.sourceBreakdown || []);
      } else if (!silent) {
        toast.error(data.message || "Failed to load sales performance.");
      }
    } catch {
      if (!silent) toast.error("Unable to connect to server.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [effectiveCompany, employeeFilter, statusFilter, dateFrom, dateTo, isAdmin]);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  // Auto-refresh every 30 seconds and when the user returns to the tab
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") fetchPerformance(true);
    };
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [fetchPerformance]);

  const openEmployeeReport = useCallback(async (employeeId: string) => {
    setReportOpen(true);
    setReportLoading(true);
    setReportData(null);
    try {
      const { ok, data } = await salesApi.getSalesEmployeeReport(employeeId, {
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
      if (ok && data.success) {
        setReportData({
          employee: data.employee,
          metrics: data.metrics,
          statusBreakdown: data.statusBreakdown,
          leads: data.leads,
          activities: data.activities,
        });
      } else {
        toast.error(data.message || "Failed to load report.");
        setReportOpen(false);
      }
    } catch {
      toast.error("Network error loading employee report.");
      setReportOpen(false);
    } finally {
      setReportLoading(false);
    }
  }, [dateFrom, dateTo, statusFilter]);

  useEffect(() => {
    if (urlEmployeeId && urlEmployeeId !== "all" && isAdmin) {
      openEmployeeReport(urlEmployeeId);
    }
  }, [urlEmployeeId, isAdmin, openEmployeeReport]);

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
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Sales Performance Monitoring</h1>
          <p className="text-gray-500 text-sm mt-1">
            Monitor team productivity, conversion rates, pipeline value, and individual employee reports.
          </p>
        </div>
        <button
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 border text-sm font-semibold rounded-xl transition-all ${
            filtersOpen ? "bg-[#11253e] border-[#11253e] text-white" : "bg-white border-gray-200 hover:bg-gray-50 text-gray-600"
          }`}
        >
          <Filter size={15} /> Filters
          {activeFilterCount > 0 && (
            <span className="px-1.5 rounded-full text-[10px] font-bold bg-[#f99d1c] text-white">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {/* Filters */}
      {filtersOpen && (
        <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-3">
          {isSuper && companies.length > 0 && (
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
            >
              <option value="">All Companies</option>
              {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          )}
          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
          >
            <option value="all">All Sales Employees</option>
            {employees.map((emp) => (
              <option key={emp.employeeId} value={emp.employeeId}>{emp.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
          >
            <option value="all">All Lead Statuses</option>
            {LEAD_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
            aria-label="Date from"
          />
          <span className="text-xs text-gray-400">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
            aria-label="Date to"
          />
          {(employeeFilter !== "all" || statusFilter !== "all" || dateFrom || dateTo) && (
            <button
              onClick={() => { setEmployeeFilter("all"); setStatusFilter("all"); setDateFrom(""); setDateTo(""); }}
              className="text-xs font-bold text-[#f99d1c] hover:underline ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Sales Reps", value: summary?.totalSalesEmployees ?? 0, icon: Users, cls: "bg-blue-50 text-blue-600" },
          { label: "Leads Created", value: summary?.totalLeadsCreated ?? 0, icon: BarChart3, cls: "bg-sky-50 text-sky-600" },
          { label: "Converted", value: summary?.convertedLeads ?? 0, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
          { label: "Conversion Rate", value: `${summary?.overallConversionRate ?? 0}%`, icon: TrendingUp, cls: "bg-orange-50 text-[#f99d1c]" },
          { label: "Pipeline Value", value: formatCurrency(summary?.estimatedDealValue), icon: DollarSign, cls: "bg-purple-50 text-purple-600" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex items-center gap-3">
              <div className={`p-2.5 rounded-xl shrink-0 ${card.cls}`}><Icon size={19} /></div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider truncate">{card.label}</p>
                <p className="text-xl font-extrabold text-[#11253e] mt-0.5 truncate">{loading ? "—" : card.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#11253e] mb-4">Leads vs Conversions by Employee</h2>
          <div className="h-64">
            {employees.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">No data to display</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={employees}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="totalLeadsCreated" name="Total Leads" fill="#11253e" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="convertedLeads" name="Converted" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="followUpsCompleted" name="Follow-ups" fill="#f99d1c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#11253e] mb-4">Lead Status Distribution</h2>
          <div className="h-64">
            {statusBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">No data to display</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={45}
                  >
                    {statusBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Lead Source Breakdown pills */}
      {sourceBreakdown.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h2 className="text-sm font-bold text-[#11253e] mb-3">Lead Sources Breakdown</h2>
          <div className="flex flex-wrap gap-2.5">
            {sourceBreakdown.map((s) => (
              <div key={s.source} className="px-4 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-[#11253e]">
                {s.source}: <strong className="text-[#f99d1c] ml-1">{s.count}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Employee Performance Table */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-bold text-[#11253e]">Individual Sales Employee Metrics</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1050px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Employee Name</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Created</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Contacted</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">In Follow-up</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Follow-ups</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Converted</th>
                <th className="px-3 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Not Conv.</th>
                <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Conv. Rate</th>
                <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Est. Deal Value</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={10} className="px-6 py-14 text-center"><Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto" /></td></tr>
              ) : employees.length === 0 ? (
                <tr><td colSpan={10} className="px-6 py-16 text-center text-sm text-gray-400">No Sales employees found.</td></tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-gray-50/50">
                    <td className="px-5 py-4">
                      <p className="font-bold text-sm text-[#11253e]">{emp.name}</p>
                      <p className="text-xs text-gray-400">{emp.email}</p>
                    </td>
                    <td className="px-3 py-4 text-center text-sm font-bold text-[#11253e]">{emp.totalLeadsCreated}</td>
                    <td className="px-3 py-4 text-center text-sm font-semibold text-indigo-700">{emp.leadsContacted}</td>
                    <td className="px-3 py-4 text-center text-sm font-semibold text-amber-700">{emp.followUpLeads}</td>
                    <td className="px-3 py-4 text-center text-sm font-semibold text-orange-600">{emp.followUpsCompleted}</td>
                    <td className="px-3 py-4 text-center text-sm font-bold text-emerald-700">{emp.convertedLeads}</td>
                    <td className="px-3 py-4 text-center text-sm font-semibold text-rose-600">{emp.notConvertedLeads}</td>
                    <td className="px-4 py-4 text-center">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {emp.conversionRate}%
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right text-sm font-bold text-[#11253e]">{formatCurrency(emp.estimatedDealValue)}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openEmployeeReport(emp.employeeId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#11253e]/5 hover:bg-[#11253e] text-[#11253e] hover:text-white text-xs font-bold transition-all"
                      >
                        <FileBarChart size={13} /> Report
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Sales Employee Performance Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#11253e]/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="bg-[#11253e] px-6 py-4 flex items-center gap-3 shrink-0">
              <div className="w-11 h-11 rounded-full bg-[#f99d1c] text-white flex items-center justify-center text-lg font-bold shrink-0">
                {reportData?.employee.name?.[0]?.toUpperCase() ?? "…"}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-white truncate">
                  {reportData ? reportData.employee.name : "Loading report…"}
                </h2>
                {reportData && (
                  <p className="text-xs text-white/60 truncate">
                    Performance report · {reportData.employee.email} · Joined {formatDate(reportData.employee.createdAt)}
                  </p>
                )}
              </div>
              <button onClick={() => setReportOpen(false)} aria-label="Close report" className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10">
                <X size={18} />
              </button>
            </div>

            {reportLoading || !reportData ? (
              <div className="p-16 text-center"><Loader2 className="w-8 h-8 text-[#f99d1c] animate-spin mx-auto" /></div>
            ) : (
              <div className="p-6 space-y-6 overflow-y-auto">
                {/* Headline numbers */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Total Leads", value: reportData.metrics.totalLeadsCreated, icon: BarChart3, cls: "bg-sky-50 text-sky-600" },
                    { label: "Converted", value: reportData.metrics.convertedLeads, icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600" },
                    { label: "Conversion Rate", value: `${reportData.metrics.conversionRate}%`, icon: TrendingUp, cls: "bg-orange-50 text-[#f99d1c]" },
                    { label: "Est. Deal Value", value: formatCurrency(reportData.metrics.estimatedDealValue), icon: DollarSign, cls: "bg-purple-50 text-purple-600" },
                  ].map(({ label, value, icon: Icon, cls }) => (
                    <div key={label} className="rounded-xl border border-gray-200 p-3.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${cls}`}><Icon size={16} /></div>
                      <p className="text-xl font-extrabold text-[#11253e] truncate">{value}</p>
                      <p className="text-xs text-gray-500">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Secondary numbers */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 rounded-xl bg-gray-50 py-3 sm:divide-x sm:divide-gray-200">
                  {[
                    { label: "Contacted", value: reportData.metrics.leadsContacted },
                    { label: "In Follow-up", value: reportData.metrics.followUpLeads },
                    { label: "Follow-ups Done", value: reportData.metrics.followUpsCompleted },
                    { label: "Converted Value", value: formatCurrency(reportData.metrics.convertedDealValue) },
                  ].map((item) => (
                    <div key={item.label} className="px-4 flex flex-col">
                      <dt className="text-xs text-gray-500">{item.label}</dt>
                      <dd className="text-sm font-bold text-[#11253e]">{item.value}</dd>
                    </div>
                  ))}
                </dl>

                {/* Status breakdown */}
                <section>
                  <h3 className="text-sm font-bold text-[#11253e] mb-2.5">Status Breakdown</h3>
                  <div className="flex h-2.5 rounded-full overflow-hidden bg-gray-100">
                    {reportData.statusBreakdown.map((sb, i) =>
                      sb.count > 0 ? <div key={sb.status} style={{ flexGrow: sb.count, backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} /> : null
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
                    {reportData.statusBreakdown.map((sb, i) => (
                      <div key={sb.status} className={`flex items-center gap-1.5 text-xs ${sb.count > 0 ? "text-[#11253e]" : "text-gray-400"}`}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {sb.status}<strong>{sb.count}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Leads */}
                <section>
                  <h3 className="text-sm font-bold text-[#11253e] mb-2.5">Assigned Leads ({reportData.leads.length})</h3>
                  {reportData.leads.length === 0 ? (
                    <p className="text-xs text-gray-400">No leads in selected filter range.</p>
                  ) : (
                    <ul className="border border-gray-200 rounded-xl divide-y divide-gray-100">
                      {reportData.leads.slice(0, 15).map((l) => (
                        <li key={l._id} className="px-4 py-3 flex items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[#11253e] truncate">{l.leadName}</p>
                            <p className="text-xs text-gray-500 truncate">{l.email}</p>
                          </div>
                          <LeadStatusBadge status={l.status} />
                          <span className="w-24 text-right text-sm font-bold text-[#11253e]">{formatCurrency(l.estimatedDealValue)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Activity timeline */}
                <section>
                  <h3 className="text-sm font-bold text-[#11253e] mb-3 flex items-center gap-1.5">
                    <Activity size={15} /> Recent Activity ({reportData.activities.length})
                  </h3>
                  {reportData.activities.length === 0 ? (
                    <p className="text-xs text-gray-400">No recent activities.</p>
                  ) : (
                    <ol className="ml-1 border-l border-gray-200 space-y-4">
                      {reportData.activities.map((act) => (
                        <li key={act._id} className="relative pl-5">
                          <span className="absolute -left-[5px] top-1.5 w-[9px] h-[9px] rounded-full bg-[#f99d1c] ring-4 ring-white" />
                          <div className="flex items-center gap-2 flex-wrap">
                            <ActivityTypeBadge type={act.type} />
                            <span className="text-[11px] text-gray-400">{formatDateTime(act.createdAt)}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#11253e] mt-1">{act.title}</p>
                          {act.description && <p className="text-xs text-gray-500 mt-0.5">{act.description}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SalesPerformancePage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-[#f99d1c]" size={28} /></div>}>
      <SalesPerformanceContent />
    </Suspense>
  );
}
