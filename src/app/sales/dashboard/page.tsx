"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Sparkles,
  PhoneCall,
  CalendarClock,
  HeartHandshake,
  CheckCircle2,
  XCircle,
  UserPlus,
  TrendingUp,
  DollarSign,
  Loader2,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
  Target,
  Briefcase,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  salesApi,
  DashboardStats,
  SalesLead,
  formatCurrency,
  formatDate,
} from "@/lib/salesApi";
import { LeadStatusBadge, LeadPriorityBadge } from "@/components/sales/SalesBadges";
import { useAuth } from "@/context/AuthContext";

const EMPTY_STATS: DashboardStats = {
  totalLeads: 0,
  newLeads: 0,
  contactedLeads: 0,
  interestedLeads: 0,
  followUpRequired: 0,
  proposalSent: 0,
  negotiation: 0,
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { ok, data } = await salesApi.getDashboardStats();
      if (ok && data.success) {
        setStats(data.stats || EMPTY_STATS);
        setFollowUps(data.upcomingFollowUps || []);
      } else {
        setError(data.message || "Failed to load dashboard data.");
      }
    } catch {
      setError("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const overviewCards = [
    {
      label: "Total Leads",
      value: stats.totalLeads,
      icon: Users,
      iconBg: "bg-slate-100 text-[#11253e]",
      borderTop: "border-t-[#11253e]",
      href: "/sales/leads",
    },
    {
      label: "New Leads",
      value: stats.newLeads,
      icon: Sparkles,
      iconBg: "bg-sky-50 text-sky-600",
      borderTop: "border-t-sky-500",
      href: "/sales/leads?status=New",
    },
    {
      label: "Contacted",
      value: stats.contactedLeads,
      icon: PhoneCall,
      iconBg: "bg-indigo-50 text-indigo-600",
      borderTop: "border-t-indigo-500",
      href: "/sales/leads?status=Contacted",
    },
    {
      label: "Follow-up Req.",
      value: stats.followUpRequired,
      icon: CalendarClock,
      iconBg: "bg-orange-50 text-[#f99d1c]",
      borderTop: "border-t-[#f99d1c]",
      href: "/sales/leads?status=Follow-up+Required",
    },
    {
      label: "Interested",
      value: stats.interestedLeads,
      icon: HeartHandshake,
      iconBg: "bg-amber-50 text-amber-600",
      borderTop: "border-t-amber-500",
      href: "/sales/leads?status=Interested",
    },
    {
      label: "Converted",
      value: stats.convertedLeads,
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-600",
      borderTop: "border-t-emerald-500",
      href: "/sales/leads?status=Converted",
    },
    {
      label: "Not Converted",
      value: stats.notConvertedLeads,
      icon: XCircle,
      iconBg: "bg-rose-50 text-rose-600",
      borderTop: "border-t-rose-500",
      href: "/sales/leads?status=Not+Converted",
    },
  ];

  const pipelineChartData = [
    { stage: "New", count: stats.newLeads, color: "#0ea5e9" },
    { stage: "Contacted", count: stats.contactedLeads, color: "#6366f1" },
    { stage: "Interested", count: stats.interestedLeads, color: "#f59e0b" },
    { stage: "Follow-up", count: stats.followUpRequired, color: "#f99d1c" },
    { stage: "Proposal", count: stats.proposalSent, color: "#9333ea" },
    { stage: "Negotiation", count: stats.negotiation, color: "#ec4899" },
    { stage: "Converted", count: stats.convertedLeads, color: "#10b981" },
    { stage: "Lost", count: stats.notConvertedLeads, color: "#f43f5e" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-8">
      {/* Header Banner */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#11253e] tracking-tight">
              Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
            </h1>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-[#f99d1c] border border-orange-200">
              Live Pipeline
            </span>
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Monitor your leads, scheduled follow-ups, and deal conversions in real time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-all"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <Link
            href="/sales/leads/new"
            className="inline-flex items-center gap-2 bg-[#f99d1c] hover:bg-[#e88f10] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md shadow-[#f99d1c]/20 transition-all active:scale-95"
          >
            <UserPlus size={15} />
            Add New Lead
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-2xl px-5 py-4 text-sm font-medium">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top 3 Performance Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pipeline Value */}
        <div className="bg-gradient-to-br from-[#11253e] to-[#1b395e] text-white rounded-2xl p-5 shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-28 h-28 bg-[#f99d1c]/15 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/65">
              Total Pipeline Value
            </span>
            <div className="p-2 rounded-xl bg-white/10 text-[#f99d1c]">
              <DollarSign size={17} />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-3xl font-extrabold tracking-tight">
              {loading ? "—" : formatCurrency(stats.totalPipelineValue)}
            </p>
            <p className="text-xs text-white/70 mt-1">
              Across <strong className="text-white">{stats.pendingLeads}</strong> active pending{" "}
              {stats.pendingLeads === 1 ? "lead" : "leads"}
            </p>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Conversion Rate
            </span>
            <div className="p-2 rounded-xl bg-orange-50 text-[#f99d1c]">
              <Target size={17} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between">
              <p className="text-3xl font-extrabold text-[#11253e]">
                {loading ? "—" : `${stats.conversionRate}%`}
              </p>
              <span className="text-xs font-semibold text-gray-400">
                {stats.convertedLeads} / {stats.totalLeads} won
              </span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-2.5">
              <div
                className="h-full bg-gradient-to-r from-[#f99d1c] to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, stats.conversionRate))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Converted Revenue & Mid-Funnel */}
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              Converted Deal Value
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <Briefcase size={17} />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-3xl font-extrabold text-emerald-700">
              {loading ? "—" : formatCurrency(stats.convertedValue)}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
              <span>
                Proposal Sent: <strong className="text-purple-700">{stats.proposalSent}</strong>
              </span>
              <span className="text-gray-300">•</span>
              <span>
                Negotiation: <strong className="text-pink-700">{stats.negotiation}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 7 Lead Status Overview Cards (Single balanced row on desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {overviewCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className={`bg-white border border-gray-100 border-t-[3px] ${card.borderTop} rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2 rounded-xl ${card.iconBg}`}>
                  <Icon size={17} />
                </div>
                <ArrowUpRight
                  size={14}
                  className="text-gray-300 group-hover:text-[#f99d1c] transition-colors"
                />
              </div>
              <div className="mt-3">
                <p className="text-2xl font-extrabold text-[#11253e] leading-none">
                  {loading ? (
                    <span className="inline-block w-8 h-6 bg-gray-100 rounded animate-pulse" />
                  ) : (
                    card.value
                  )}
                </p>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mt-1.5 truncate">
                  {card.label}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Pipeline Stage Chart */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-[#f99d1c]" />
            <h2 className="font-bold text-[#11253e] text-sm">Lead Pipeline Distribution</h2>
          </div>
          <Link href="/sales/leads" className="text-xs font-bold text-[#f99d1c] hover:underline">
            Manage Leads →
          </Link>
        </div>
        <div className="h-56">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="animate-spin text-[#f99d1c]" size={24} />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="count" name="Leads" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  {pipelineChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Upcoming Follow-ups */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock size={18} className="text-[#f99d1c]" />
            <h2 className="font-bold text-[#11253e] text-sm">Upcoming Follow-ups</h2>
          </div>
          <Link href="/sales/leads?status=Follow-up+Required" className="text-xs font-bold text-[#f99d1c] hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="p-10 flex items-center justify-center">
            <Loader2 className="animate-spin text-[#f99d1c]" size={24} />
          </div>
        ) : followUps.length === 0 ? (
          <div className="p-12 text-center my-auto">
            <CalendarClock size={32} className="mx-auto text-gray-200 mb-2" />
            <p className="text-sm font-semibold text-gray-500">No upcoming follow-ups scheduled</p>
            <p className="text-xs text-gray-400 mt-1">Schedule a follow-up date on any lead to see it here.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {followUps.map((lead) => {
              const isOverdue =
                lead.nextFollowUpDate &&
                new Date(lead.nextFollowUpDate) < new Date(new Date().setHours(0, 0, 0, 0));
              return (
                <Link
                  key={lead._id}
                  href={`/sales/leads/${lead._id}`}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/80 transition-colors"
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
                    <p
                      className={`text-xs font-bold ${
                        isOverdue ? "text-rose-600" : "text-[#11253e]"
                      }`}
                    >
                      {formatDate(lead.nextFollowUpDate)}
                      {isOverdue && " · Overdue"}
                    </p>
                    <div className="mt-1">
                      <LeadStatusBadge status={lead.status} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
