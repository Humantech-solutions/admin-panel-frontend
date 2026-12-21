"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { CheckCircle2, DollarSign, Eye, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { salesApi, SalesLead, formatCurrency, formatDate } from "@/lib/salesApi";
import { LeadPriorityBadge } from "@/components/sales/SalesBadges";

export default function ConvertedLeadsPage() {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchConverted = useCallback(async () => {
    setLoading(true);
    try {
      const { ok, data } = await salesApi.getLeads({
        status: "Converted",
        search: search.trim() || undefined,
      });
      if (ok && data.success) setLeads(data.leads || []);
      else toast.error(data.message || "Failed to load converted leads.");
    } catch {
      toast.error("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchConverted, 200);
    return () => clearTimeout(t);
  }, [fetchConverted]);

  const totalValue = leads.reduce((sum, l) => sum + Number(l.estimatedDealValue || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-[#11253e] tracking-tight">Converted Leads</h1>
        <p className="text-gray-500 text-sm mt-1">All deals successfully won and converted by you.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={22} /></div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Converted</p>
            <p className="text-2xl font-extrabold text-[#11253e] mt-0.5">{leads.length}</p>
          </div>
        </div>
        <div className="bg-white border border-gray-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
          <div className="p-3 rounded-xl bg-orange-50 text-[#f99d1c]"><DollarSign size={22} /></div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Converted Deal Value</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-0.5">{formatCurrency(totalValue)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search converted leads…"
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
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Converted On</th>
                <th className="px-5 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-14 text-center"><Loader2 className="w-6 h-6 text-[#f99d1c] animate-spin mx-auto" /></td></tr>
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <CheckCircle2 size={36} className="mx-auto text-gray-200 mb-3" />
                    <p className="text-gray-600 font-semibold text-sm">No converted leads yet</p>
                    <p className="text-gray-400 text-xs mt-1">Keep following up on interested prospects to close deals!</p>
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-gray-50/50">
                    <td className="px-5 py-4">
                      <p className="font-bold text-sm text-[#11253e]">{lead.leadName}</p>
                      <p className="text-xs text-gray-400">{lead.companyName || lead.serviceInterestedIn || "—"}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-600">
                      <p className="font-semibold">{lead.contactPersonName || "—"}</p>
                      <p className="text-gray-400">{lead.email}</p>
                    </td>
                    <td className="px-5 py-4 text-xs font-medium text-gray-600">{lead.leadSource}</td>
                    <td className="px-5 py-4"><LeadPriorityBadge priority={lead.priority} /></td>
                    <td className="px-5 py-4 text-sm font-extrabold text-emerald-700">{formatCurrency(lead.estimatedDealValue)}</td>
                    <td className="px-5 py-4 text-xs text-gray-600">{formatDate(lead.convertedAt || lead.updatedAt)}</td>
                    <td className="px-5 py-4 text-right">
                      <Link href={`/sales/leads/${lead._id}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#11253e]/5 hover:bg-[#11253e] text-[#11253e] hover:text-white text-xs font-bold transition-all">
                        <Eye size={13} /> View
                      </Link>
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
