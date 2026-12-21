"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { XCircle, RotateCcw, Eye, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { salesApi, SalesLead, formatCurrency, formatDate } from "@/lib/salesApi";
import { LeadPriorityBadge } from "@/components/sales/SalesBadges";

export default function NotConvertedLeadsPage() {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [reopeningId, setReopeningId] = useState<string | null>(null);

  const fetchNotConverted = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data } = await salesApi.getLeads({
        status: "Not Converted",
        search: search.trim() || undefined,
      });
      if (ok && data.success) setLeads(data.leads || []);
      else toast.error(data.message || "Failed to load leads.");
    } catch {
      toast.error("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchNotConverted, 200);
    return () => clearTimeout(t);
  }, [fetchNotConverted]);

  const handleReopen = async (leadId: string) => {
    setReopeningId(leadId);
    try {
      const { ok, data } = await salesApi.updateLeadStatus(leadId, {
        status: "Follow-up Required",
        note: "Lead reopened for follow-up.",
      });
      if (ok && data.success) {
        toast.success("Lead reopened as Follow-up Required.");
        fetchNotConverted();
      } else {
        toast.error(data.message || "Failed to reopen lead.");
      }
    } catch {
      toast.error("Network error reopening lead.");
    } finally {
      setReopeningId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Not Converted Leads</h1>
        <p className="text-gray-500 text-sm mt-1">
          Review lost opportunities ({leads.length}) or reopen promising leads for another follow-up.
        </p>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search not converted leads…"
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:border-[#f99d1c]"
          />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[720px]">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100">
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Lead / Company</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Source</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Priority</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Deal Value</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Last Updated</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-14 text-center"><Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto" /></td></tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <XCircle size={36} className="mx-auto text-gray-200 mb-3" />
                    <p className="text-gray-600 font-semibold text-sm">No not converted leads</p>
                    <p className="text-gray-400 text-xs mt-1">Great work — none of your leads are marked Not Converted.</p>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-4">
                      <p className="font-bold text-sm text-[#11253e]">{lead.leadName}</p>
                      <p className="text-xs text-gray-400">{lead.companyName || "—"}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-600">
                      <p className="font-semibold">{lead.contactPersonName || "—"}</p>
                      <p className="text-gray-400">{lead.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-gray-600">{lead.leadSource}</td>
                    <td className="px-5 py-4"><LeadPriorityBadge priority={lead.priority} /></td>
                    <td className="px-5 py-4 text-sm font-bold text-[#11253e]">{formatCurrency(lead.estimatedDealValue)}</td>
                    <td className="px-5 py-4 text-xs text-gray-600">{formatDate(lead.updatedAt)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleReopen(lead._id)}
                          disabled={reopeningId === lead._id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-[#f99d1c] text-amber-700 hover:text-white border border-amber-200 text-xs font-bold transition-all disabled:opacity-50"
                        >
                          <RotateCcw size={13} /> Reopen
                        </button>
                        <Link href={`/sales/leads/${lead._id}`} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-[#11253e] text-gray-700 hover:text-white text-xs font-bold transition-all">
                          <Eye size={13} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
