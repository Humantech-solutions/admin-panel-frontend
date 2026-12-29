"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles,
  PhoneCall,
  CalendarClock,
  CheckCircle2,
  XCircle,
  UserPlus,
  Activity,
  DollarSign,
  Loader2,
  AlertCircle,
  Target,
  Briefcase,
} from "lucide-react";
import {
  salesApi,
  DashboardStats,
  SalesLead,
  SalesLeadActivity,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/salesApi";
import { LeadStatusBadge, LeadPriorityBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";

const EMPTY_STATS: DashboardStats = {
  totalLeads: 0,
  newLeads: 0,
  contactedLeads: 0,
  followUpLeads: 0,
  convertedLeads: 0,
  notConvertedLeads: 0,
  pendingLeads: 0,
  conversionRate: 0,
  totalPipelineValue: 0,
  convertedValue: 0,
};

export default function SalesDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [followUps, setFollowUps] = useState<SalesLead[]>([]);
  const [recent, setRecent] = useState<SalesLeadActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // silent: a background refresh, with no spinner, and a failure keeps the figures already shown
  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { ok, data } = await salesApi.getDashboardStats();
      if (ok && data.success) {
        setError("");
        setStats(data.stats || EMPTY_STATS);
        setFollowUps(data.upcomingFollowUps || []);
        setRecent(data.recentActivities || []);
      } else if (!silent) {
        setError(data.message || "Failed to load dashboard data.");
      }
    } catch {
      if (!silent) setError("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();

    // Auto-refresh every 30 seconds and when the user returns to the tab
    const refresh = () => {
      if (document.visibilityState === "visible") fetchDashboard(true);
    };
    const interval = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [fetchDashboard]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const startOfToday = new Date(new Date().setHours(0, 0, 0, 0));
  const overdueCount = followUps.filter((l) => l.nextFollowUpDate && new Date(l.nextFollowUpDate) < startOfToday).length;
  const share = (n: number) => (stats.totalLeads > 0 ? Math.round((n / stats.totalLeads) * 100) : 0);

  // Frosted-glass surface shared by every card
  const glass =
    "bg-white/80 backdrop-blur-xl border border-gray-200/70 shadow-[0_4px_24px_rgba(17,37,62,0.06)]";

  const stageCards = [
    { label: "New", value: stats.newLeads, icon: Sparkles, tint: "text-sky-600 bg-sky-500/15", bar: "bg-sky-500", href: "/sales/leads?status=New" },
    { label: "Contacted", value: stats.contactedLeads, icon: PhoneCall, tint: "text-indigo-600 bg-indigo-500/15", bar: "bg-indigo-500", href: "/sales/leads?status=Contacted" },
    { label: "Follow-up", value: stats.followUpLeads, icon: CalendarClock, tint: "text-[#f99d1c] bg-[#f99d1c]/15", bar: "bg-[#f99d1c]", href: "/sales/leads?status=Follow-up" },
    { label: "Converted", value: stats.convertedLeads, icon: CheckCircle2, tint: "text-emerald-600 bg-emerald-500/15", bar: "bg-emerald-500", href: "/sales/leads?status=Converted" },
    { label: "Not Converted", value: stats.notConvertedLeads, icon: XCircle, tint: "text-rose-600 bg-rose-500/15", bar: "bg-rose-500", href: "/sales/leads?status=Not+Converted" },
  ];

  return (
    <div>
      <div className="space-y-6 max-w-7xl mx-auto pb-8">
        {/* Header */}
        <div className={`${glass} rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{todayLabel}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#11253e] tracking-tight">
                {greeting}{user?.name ? `, ${user.name.split(" ")[0]}` : ""} 👋
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
              </span>
            </div>
            <p className="text-gray-500 text-sm mt-1">
              {loading
                ? "Loading your pipeline…"
                : overdueCount > 0
                ? `You have ${overdueCount} overdue follow-up${overdueCount === 1 ? "" : "s"} — let's catch up.`
                : stats.pendingLeads > 0
                ? `${stats.pendingLeads} open lead${stats.pendingLeads === 1 ? "" : "s"} in your pipeline. Keep it moving.`
                : "No open leads. Add a new lead to get started."}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/sales/leads/new"
              className="inline-flex items-center gap-2 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-[#f99d1c]/30 transition-all active:scale-95"
            >
              <UserPlus size={15} />
              Add New Lead
            </Link>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-3 bg-red-50/80 backdrop-blur border border-red-200 text-red-700 rounded-2xl px-5 py-4 text-sm font-medium">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Highlight cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative overflow-hidden rounded-3xl p-5 text-white bg-gradient-to-br from-[#11253e]/95 to-[#1b395e]/90 backdrop-blur-xl border border-white/15 shadow-[0_8px_32px_rgba(17,37,62,0.3)]">
            <div className="absolute -right-8 -top-8 w-32 h-32 bg-[#f99d1c]/30 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between relative">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/65">Total Pipeline Value</span>
              <div className="p-2 rounded-xl bg-white/10 border border-white/10 text-[#f99d1c]"><DollarSign size={17} /></div>
            </div>
            <p className="text-3xl font-extrabold tracking-tight mt-4 relative">
              {loading ? "—" : formatCurrency(stats.totalPipelineValue)}
            </p>
            <p className="text-xs text-white/70 mt-1 relative">
              Across <strong className="text-white">{stats.pendingLeads}</strong> open {stats.pendingLeads === 1 ? "lead" : "leads"}
            </p>
          </div>

          <div className={`${glass} rounded-3xl p-5`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Conversion Rate</span>
              <div className="p-2 rounded-xl bg-[#f99d1c]/15 text-[#f99d1c]"><Target size={17} /></div>
            </div>
            <div className="flex items-baseline justify-between mt-4">
              <p className="text-3xl font-extrabold text-[#11253e]">{loading ? "—" : `${stats.conversionRate}%`}</p>
              <span className="text-xs font-semibold text-gray-400">{stats.convertedLeads} / {stats.totalLeads} won</span>
            </div>
            <div className="w-full h-2 bg-black/5 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-gradient-to-r from-[#f99d1c] to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, stats.conversionRate))}%` }}
              />
            </div>
          </div>

          <div className={`${glass} rounded-3xl p-5`}>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Converted Deal Value</span>
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600"><Briefcase size={17} /></div>
            </div>
            <p className="text-3xl font-extrabold text-emerald-700 mt-4">
              {loading ? "—" : formatCurrency(stats.convertedValue)}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
              <span>In Follow-up: <strong className="text-orange-700">{stats.followUpLeads}</strong></span>
              <span className="text-gray-300">•</span>
              <span>Overdue: <strong className={overdueCount > 0 ? "text-rose-600" : "text-[#11253e]"}>{overdueCount}</strong></span>
            </div>
          </div>
        </div>

        {/* Pipeline stages: same five statuses as the lead page */}
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-sm font-bold text-[#11253e]">Pipeline Stages</h2>
            <Link href="/sales/leads" className="text-xs font-bold text-[#f99d1c] hover:underline">
              {stats.totalLeads} total leads →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {stageCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className={`${glass} rounded-2xl p-4 hover:bg-white hover:-translate-y-0.5 hover:shadow-lg transition-all group`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className={`p-2 rounded-xl ${card.tint}`}><Icon size={17} /></div>
                    <span className="text-[10px] font-bold text-gray-400">Step {idx + 1}</span>
                  </div>
                  <p className="text-3xl font-extrabold text-[#11253e] leading-none mt-4">
                    {loading ? <span className="inline-block w-8 h-7 bg-black/5 rounded animate-pulse" /> : card.value}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">{card.label}</p>
                    <span className="text-[11px] font-semibold text-gray-400">{share(card.value)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-black/5 rounded-full overflow-hidden mt-2">
                    <div className={`h-full ${card.bar} rounded-full transition-all duration-500`} style={{ width: `${share(card.value)}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Upcoming Follow-ups */}
          <div className={`${glass} rounded-3xl overflow-hidden flex flex-col lg:col-span-3`}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock size={18} className="text-[#f99d1c]" />
                <h2 className="font-bold text-[#11253e] text-sm">Upcoming Follow-ups</h2>
              </div>
              <Link href="/sales/follow-ups" className="text-xs font-bold text-[#f99d1c] hover:underline">View all →</Link>
            </div>
            {loading ? (
              <div className="p-10 flex items-center justify-center">
                <Loader2 className="animate-spin text-[#f99d1c]" size={24} />
              </div>
            ) : followUps.length === 0 ? (
              <div className="p-10 text-center my-auto">
                <CalendarClock size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-500">No upcoming follow-ups</p>
                <p className="text-xs text-gray-400 mt-1">Schedule a follow-up date on any lead to see it here.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
                {followUps.map((lead) => {
                  const isOverdue = lead.nextFollowUpDate && new Date(lead.nextFollowUpDate) < startOfToday;
                  return (
                    <Link
                      key={lead._id}
                      href={`/sales/leads/${lead._id}`}
                      className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/80 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm text-[#11253e] truncate">{lead.leadName}</p>
                          <LeadPriorityBadge priority={lead.priority} />
                        </div>
                        <p className="text-xs text-gray-400 truncate mt-0.5">
                          {lead.companyName || lead.contactPersonName || lead.email}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xs font-bold ${isOverdue ? "text-rose-600" : "text-[#11253e]"}`}>
                          {formatDate(lead.nextFollowUpDate)}
                          {isOverdue && " · Overdue"}
                        </p>
                        <div className="mt-1"><LeadStatusBadge status={lead.status} /></div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className={`${glass} rounded-3xl overflow-hidden flex flex-col lg:col-span-2`}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-[#f99d1c]" />
                <h2 className="font-bold text-[#11253e] text-sm">Recent Activity</h2>
              </div>
              <Link href="/sales/activities" className="text-xs font-bold text-[#f99d1c] hover:underline">View all →</Link>
            </div>
            {loading ? (
              <div className="p-10 flex items-center justify-center">
                <Loader2 className="animate-spin text-[#f99d1c]" size={24} />
              </div>
            ) : recent.length === 0 ? (
              <div className="p-10 text-center my-auto">
                <Activity size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm font-semibold text-gray-500">No activity yet</p>
              </div>
            ) : (
              <ul className="px-5 py-3 max-h-80 overflow-y-auto">
                {recent.slice(0, 6).map((a) => {
                  const lead = typeof a.leadId === "object" ? a.leadId : null;
                  return (
                    <li key={a._id} className="relative pl-5 py-2.5 border-l border-gray-200 last:border-transparent">
                      <span className="absolute -left-[5px] top-4 w-2.5 h-2.5 rounded-full bg-[#f99d1c] ring-4 ring-orange-100" />
                      <p className="text-xs font-semibold text-[#11253e] truncate">{a.title}</p>
                      <p className="text-[11px] text-gray-400 truncate">
                        {lead?.leadName ? `${lead.leadName} · ` : ""}{formatDateTime(a.createdAt)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
