"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Activity, Loader2, RefreshCw, Filter } from "lucide-react";
import { toast } from "sonner";
import {
  salesApi,
  SalesLeadActivity,
  ACTIVITY_TYPE_LABELS,
  formatDateTime,
} from "@/lib/salesApi";
import { ActivityTypeBadge, LeadStatusBadge } from "@/components/sales/SalesBadges";

export default function MyActivitiesPage() {
  const [activities, setActivities] = useState<SalesLeadActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data } = await salesApi.getMyActivities({
        type: typeFilter !== "all" ? typeFilter : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      if (ok && data.success) {
        setActivities(data.activities || []);
      } else {
        toast.error(data.message || "Failed to load activities.");
      }
    } catch {
      toast.error("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">My Activities</h1>
          <p className="text-gray-500 text-sm mt-1">
            Chronological log of all lead updates, status changes, and follow-ups ({activities.length}).
          </p>
        </div>
        <button
          onClick={fetchActivities}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 text-sm font-semibold rounded-xl"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-400">
          <Filter size={14} /> Filter:
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
        >
          <option value="all">All Activity Types</option>
          {Object.entries(ACTIVITY_TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
          aria-label="From date"
        />
        <span className="text-xs text-gray-400">to</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-[#11253e]"
          aria-label="To date"
        />
        {(typeFilter !== "all" || dateFrom || dateTo) && (
          <button
            onClick={() => { setTypeFilter("all"); setDateFrom(""); setDateTo(""); }}
            className="text-xs font-bold text-[#f99d1c] hover:underline ml-auto"
          >
            Clear
          </button>
        )}
      </div>

      {/* Timeline */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6">
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-2">
            <Loader2 className="w-7 h-7 text-[#f99d1c] animate-spin" />
            <p className="text-sm text-gray-400">Loading activity history…</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="py-16 text-center">
            <Activity size={36} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-600 font-semibold text-sm">No activities found</p>
            <p className="text-gray-400 text-xs mt-1">Start creating leads and logging follow-ups to build your history.</p>
          </div>
        ) : (
          <div className="space-y-4 relative before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-px before:bg-gray-200">
            {activities.map((act) => {
              const leadObj = typeof act.leadId === "object" && act.leadId ? act.leadId : null;
              return (
                <div key={act._id} className="relative pl-9">
                  <span className="absolute left-0 top-2 w-6 h-6 rounded-full bg-white border-2 border-[#f99d1c] flex items-center justify-center shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-[#f99d1c]" />
                  </span>
                  <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-4 hover:border-gray-200 transition-colors">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <ActivityTypeBadge type={act.type} />
                        {leadObj && (
                          <Link
                            href={`/sales/leads/${leadObj._id}`}
                            className="text-xs font-bold text-[#11253e] hover:text-[#f99d1c] hover:underline"
                          >
                            {leadObj.leadName}
                          </Link>
                        )}
                        {leadObj?.status && <LeadStatusBadge status={leadObj.status} />}
                      </div>
                      <span className="text-[11px] text-gray-400 font-medium">{formatDateTime(act.createdAt)}</span>
                    </div>
                    <p className="text-sm font-bold text-[#11253e] mt-2">{act.title}</p>
                    {act.description && (
                      <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{act.description}</p>
                    )}
                    {act.previousStatus && act.newStatus && (
                      <p className="text-[11px] text-indigo-700 font-semibold mt-1.5">
                        {act.previousStatus} → {act.newStatus}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
