"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useParams } from "next/navigation";
import { API_BASE_URL } from "@/config/api";
import { useCompanies } from "@/lib/useCompanies";
import { useAuth } from "@/context/AuthContext";
import {
  Briefcase,
  Mail,
  ExternalLink,
  Search,
  Calendar,
  FileText,
  Sparkles,
} from "lucide-react";
import AIAnalysisPanel from "./AIAnalysisPanel";

interface CareerApplication {
  _id: string;
  name: string;
  email: string;
  linkedin: string;
  resume?: string;
  pageTitle: string;
  pageUrl: string;
  appliedAt: string;
}

function CareerDashboardContent() {
  const searchParams = useSearchParams();
  const routeParams = useParams();
  const { user } = useAuth();
  const { companies } = useCompanies();
  const portalParam = typeof routeParams?.portal === "string" && !["admin", "organization"].includes(routeParams.portal)
    ? routeParams.portal
    : null;
  const companyFilter = searchParams.get("company") || portalParam || (user as any)?.companySlug;
  const websiteFilter = searchParams.get("website") || searchParams.get("project");

  const [applications, setApplications] = useState<CareerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [analysisId, setAnalysisId] = useState<string | null>(null);

  const allWebsites = companies.flatMap((c) => (c as any)?.websites || []);
  const matchedWebsite = allWebsites.find(
    (w: any) => w.slug === websiteFilter || w._id === websiteFilter || w.name === websiteFilter
  );
  const websiteDisplayName = matchedWebsite?.name || websiteFilter;

  // Helper to resolve clean resume URL
  const getResumeUrl = (resume?: string) => {
    if (!resume || !resume.trim()) return null;
    const clean = resume.trim();
    if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
    const base = API_BASE_URL.replace(/\/+$/, "");
    const path = clean.startsWith("/") ? clean : `/${clean}`;
    return `${base}${path}`;
  };

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem("adminToken");
      const params = new URLSearchParams();
      if (companyFilter && companyFilter !== "all") params.append("company", companyFilter);
      if (websiteFilter && websiteFilter !== "all") params.append("website", websiteFilter);
      const queryStr = params.toString() ? `?${params.toString()}` : "";
      const url = `${API_BASE_URL}/api/career/all${queryStr}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setApplications(data.applications || []);
      }
    } catch (error) {
      console.error("Error fetching applications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [companyFilter, websiteFilter]);

  const filteredApps = applications.filter(
    (app) =>
      (app.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (app.pageTitle || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const analysisApp = filteredApps.find((a) => a._id === analysisId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#11253e]">
            {websiteDisplayName || "All"} - Career Applications
          </h1>
          <p className="text-gray-500 text-sm mt-1">Manage and review candidates who applied through the website.</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search applicants..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#f99d1c]/20 focus:border-[#f99d1c] w-full md:w-64 transition-all"
          />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Applicant</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Job Role (Page)</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Applied Date</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center w-36">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-400">Loading applications...</td>
                </tr>
              ) : filteredApps.length > 0 ? (
                filteredApps.map((app) => (
                  <tr key={app._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-[#11253e]">{app.name}</span>
                        <a
                          href={`mailto:${app.email}`}
                          className="text-xs text-gray-500 hover:text-[#f99d1c] hover:underline flex items-center gap-1 mt-0.5 transition-colors"
                          title={`Email ${app.email}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Mail size={12} className="shrink-0" /> {app.email}
                        </a>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm text-[#11253e] font-medium max-w-[200px] truncate" title={app.pageTitle}>
                          {app.pageTitle.split(" — ")[0].split(" | ")[0]}
                        </span>
                        <a
                          href={app.pageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] text-[#f99d1c] hover:underline flex items-center gap-1 mt-0.5"
                        >
                          View Job Page <ExternalLink size={10} />
                        </a>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-gray-500 flex items-center gap-1.5">
                        <Calendar size={14} /> {new Date(app.appliedAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {getResumeUrl(app.resume) && (
                          <a
                            href={getResumeUrl(app.resume)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-gray-400 hover:text-[#f99d1c] hover:bg-[#f99d1c]/10 rounded-lg transition-all"
                            title="View / Download Resume"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <FileText size={18} className="text-[#f99d1c]" />
                          </a>
                        )}
                        <button
                          onClick={() => setAnalysisId(app._id)}
                          className="p-2 hover:bg-indigo-50 rounded-lg transition-all"
                          title="AI Analysis"
                          aria-label={`AI analysis for ${app.name}`}
                        >
                          <Sparkles size={18} className="text-indigo-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mb-3">
                        <Briefcase className="text-gray-300" size={24} />
                      </div>
                      <p className="text-gray-500 text-sm">No applications found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {analysisApp && (
        <AIAnalysisPanel
          key={analysisApp._id}
          application={analysisApp}
          resumeUrl={getResumeUrl(analysisApp.resume)}
          onClose={() => setAnalysisId(null)}
        />
      )}
    </div>
  );
}

export default function CareerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-400">Loading Career Applications...</div>}>
      <CareerDashboardContent />
    </Suspense>
  );
}
