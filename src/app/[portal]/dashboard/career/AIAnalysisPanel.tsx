"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle, Briefcase, Calendar, Check, CheckCircle2, ChevronDown, ChevronUp,
  ExternalLink, FileText, GraduationCap, Info, Loader2, Mail, MapPin, Phone, Sparkles, X,
} from "lucide-react";
import { ANALYSIS_API_URL, RECRUITPRO_URL } from "@/config/api";

export interface AnalysisApplicant {
  _id: string;
  name: string;
  email: string;
  linkedin: string;
  pageTitle: string;
  pageUrl: string;
  appliedAt: string;
}

interface Analysis {
  job: { slug: string; title: string; url: string; source?: "recruitpro" | "website" };
  engine: "gemini" | "rules";
  matchScore: number;
  verdict: string;
  eligible: boolean;
  eligibilityThreshold: number;
  technicalScore: number;
  experienceScore: number | null;
  educationScore: number | null;
  experienceYears: number | null;
  education: string | null;
  matchingSkills: string[];
  missingSkills: string[];
  strengths: string[];
  experienceNote: string;
  educationNote: string;
  recommendation: string;
  candidate: { phone: string | null; location: string | null };
  availableJobs: JobOption[];
  autoSelectedJob?: boolean;
}

type JobOption = { slug: string; title: string };

interface Props {
  application: AnalysisApplicant;
  resumeUrl: string | null;
  onClose: () => void;
}

const SKILL_LIMIT = 6;

const CARD = "bg-white border border-gray-100 rounded-2xl shadow-sm p-5";

const tone = (score: number) => (score >= 75 ? "#10b981" : score >= 50 ? "#f99d1c" : "#ef4444");

function ScoreBar({ label, score }: { label: string; score: number | null }) {
  return (
    <div>
      <div className="flex justify-between items-baseline text-xs mb-1.5">
        <span className="text-gray-600">{label}</span>
        {score == null
          ? <span className="text-[11px] text-gray-400">Not required in JD</span>
          : <span className="font-bold text-[#11253e]">{score}%</span>}
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        {score != null && <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: tone(score) }} />}
      </div>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const length = 2 * Math.PI * 42;
  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="42" fill="none" stroke="#f1f5f9" strokeWidth="9" />
        <circle cx="50" cy="50" r="42" fill="none" stroke={tone(score)} strokeWidth="9" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-[#11253e]">{score}%</span>
        <span className="text-[10px] uppercase tracking-wider text-gray-400">match</span>
      </div>
    </div>
  );
}

function SkillList({ title, skills, matched }: { title: string; skills: string[]; matched: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? skills : skills.slice(0, SKILL_LIMIT);
  const Icon = matched ? CheckCircle2 : AlertTriangle;
  return (
    <div className={CARD}>
      <div className="flex items-center justify-between mb-3">
        <h4 className="flex items-center gap-2 text-sm font-bold text-[#11253e]">
          <Icon size={16} className={matched ? "text-emerald-500" : "text-amber-500"} /> {title}
        </h4>
        <span className={`text-[11px] font-bold rounded-full px-2 py-0.5 ${matched ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{skills.length}</span>
      </div>
      {skills.length === 0 && <p className="text-xs text-gray-400">None</p>}
      <div className="flex flex-wrap gap-2">
        {shown.map((s) => (
          <span key={s} className={`text-xs font-medium rounded-full border px-3 py-1 ${matched ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-amber-50 border-amber-100 text-amber-800"}`}>
            {s}
          </span>
        ))}
      </div>
      {skills.length > SKILL_LIMIT && (
        <button onClick={() => setExpanded(!expanded)} className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#11253e] hover:text-[#f99d1c]">
          {expanded ? "Show less" : `Show more (+${skills.length - SKILL_LIMIT})`}
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
      )}
    </div>
  );
}

function Detail({ icon: Icon, label, value, wide }: { icon: React.ElementType; label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`flex items-start gap-3 min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="w-8 h-8 rounded-lg bg-[#11253e]/5 text-[#11253e] flex items-center justify-center shrink-0">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] text-gray-400">{label}</p>
        <div className="text-[13px] font-semibold text-[#11253e] break-words">{value}</div>
      </div>
    </div>
  );
}

export default function AIAnalysisPanel({ application, resumeUrl, onClose }: Props) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [jobOptions, setJobOptions] = useState<JobOption[]>([]);
  const [jobSlug, setJobSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setError("");
      setAnalysis(null);
      try {
        const response = await fetch(`${ANALYSIS_API_URL}/api/career/${application._id}/analyze`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
          },
          body: JSON.stringify(jobSlug ? { jobSlug } : {}),
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (!data?.success) {
          if (response.status === 404 && !data?.message) throw new Error("The analysis service is not available on this server yet. Deploy the updated CRM backend.");
          if (response.status === 401) throw new Error("The analysis server did not accept your login. Sign out, sign in again and retry.");
          throw new Error(data?.message || `Analysis failed (status ${response.status}).`);
        }
        setJobOptions(data.analysis.availableJobs || []);
        setAnalysis(data.analysis);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Analysis failed.");
      }
      setLoading(false);
    })();
    return () => controller.abort();
  }, [application._id, jobSlug, attempt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const role = analysis?.job.title || application.pageTitle.split(" — ")[0].split(" | ")[0];
  const initials = application.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

  const scheduleInterview = () => {
    if (!analysis?.eligible) return;
    // Sent in the URL fragment so candidate details are not written to server logs.
    // The timestamp stops the browser reusing an old cached copy of the RecruitPro page.
    const params = new URLSearchParams({ name: application.name, email: application.email, role: analysis.job.title });
    if (analysis.candidate.phone) params.set("phone", analysis.candidate.phone);
    if (analysis.candidate.location) params.set("location", analysis.candidate.location);
    if (analysis.education) params.set("education", analysis.education);
    if (analysis.experienceYears != null) params.set("experience", String(analysis.experienceYears));
    if (resumeUrl) params.set("resume", resumeUrl);
    window.open(`${RECRUITPRO_URL}/schedule-interview?t=${Date.now()}#${params.toString()}`, "_blank", "noopener,noreferrer");
  };

  const years = analysis?.experienceYears;
  const experienceText = years == null ? "Not specified" : years === 0 ? "Fresher" : `${years} ${years === 1 ? "year" : "years"}`;
  const linkedinUrl = application.linkedin && (/^https?:\/\//i.test(application.linkedin) ? application.linkedin : `https://${application.linkedin}`);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end bg-[#11253e]/60 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`AI analysis for ${application.name}`}
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-2xl bg-[#f6f7f9] shadow-2xl flex flex-col animate-in slide-in-from-right duration-300"
      >
        <header className="bg-[#11253e] text-white px-5 sm:px-6 py-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#f99d1c] text-[#11253e] font-bold flex items-center justify-center shrink-0">{initials}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold truncate">{application.name}</h2>
                {analysis && (
                  <span className={`text-[11px] font-bold rounded-full px-2.5 py-0.5 ${analysis.eligible ? "bg-emerald-400/15 text-emerald-300" : "bg-red-400/15 text-red-300"}`}>
                    {analysis.eligible ? "Eligible" : "Not eligible"}
                  </span>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-white/70 mt-1">
                <Briefcase size={12} /> {role}
                <span className="text-white/30">•</span>
                Applied {new Date(application.appliedAt).toLocaleDateString()}
              </p>
            </div>
            <button onClick={onClose} aria-label="Close" className="p-2 -m-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10">
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          <section className={CARD}>
            <h3 className="text-sm font-bold text-[#11253e] mb-4">Candidate details</h3>
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
              <Detail icon={Mail} label="Email" value={<a href={`mailto:${application.email}`} className="break-all hover:text-[#f99d1c]">{application.email}</a>} />
              <Detail icon={Phone} label="Phone" value={analysis?.candidate.phone || "Not specified"} />
              <Detail icon={GraduationCap} label="Education" value={analysis?.education || "Not specified"} />
              <Detail icon={MapPin} label="Location" value={analysis?.candidate.location || "Not specified"} />
              <Detail icon={Briefcase} label="Experience" value={experienceText} />
              <Detail icon={Calendar} label="Applied on" value={new Date(application.appliedAt).toLocaleString()} />
              {showMore && (
                <>
                  <Detail wide icon={ExternalLink} label="LinkedIn" value={linkedinUrl ? <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="hover:text-[#f99d1c] underline">Open profile</a> : "Not specified"} />
                  <Detail wide icon={ExternalLink} label="Source page" value={<a href={application.pageUrl} target="_blank" rel="noopener noreferrer" className="break-all hover:text-[#f99d1c] underline">{application.pageUrl}</a>} />
                </>
              )}
            </div>
            <button onClick={() => setShowMore(!showMore)} className="mt-4 flex items-center gap-1 text-xs font-semibold text-[#11253e] hover:text-[#f99d1c]">
              {showMore ? "View less" : "View more"} {showMore ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </section>

          {jobOptions.length > 0 && (
            <section className={CARD}>
              <div className="flex items-center justify-between gap-3 mb-2">
                <label htmlFor="analysis-job" className="text-sm font-bold text-[#11253e]">Compared with job description</label>
                {analysis && (
                  <a href={analysis.job.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-semibold text-[#f99d1c] hover:underline shrink-0">
                    View JD <ExternalLink size={11} />
                  </a>
                )}
              </div>
              <select
                id="analysis-job"
                value={jobSlug || analysis?.job.slug || ""}
                onChange={(e) => setJobSlug(e.target.value)}
                className="w-full text-sm font-medium text-[#11253e] border border-gray-200 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#f99d1c]/30 focus:border-[#f99d1c]"
              >
                <option value="" disabled>Select a role</option>
                {jobOptions.map((j) => <option key={j.slug} value={j.slug}>{j.title}</option>)}
              </select>
              {analysis && (
                <p className="mt-2 text-[11px] text-gray-400">
                  Job text from {analysis.job.source === "recruitpro" ? "RecruitPro" : "the saved website copy (not found in RecruitPro)"}.
                </p>
              )}
              {analysis?.autoSelectedJob && (
                <p className="flex items-start gap-1.5 mt-2 text-[11px] text-amber-700">
                  <Info size={13} className="shrink-0 mt-px" /> Applied from a general page, so the closest opening was picked automatically.
                </p>
              )}
            </section>
          )}

          {loading && (
            <div className={`${CARD} flex flex-col items-center gap-3 py-12 text-sm text-gray-500`}>
              <Loader2 size={24} className="animate-spin text-[#f99d1c]" /> Analysing resume against the job description...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <button onClick={() => setAttempt(attempt + 1)} className="text-xs font-bold underline">Try again</button>
            </div>
          )}

          {analysis && (
            <>
              <section className={`${CARD} flex flex-col sm:flex-row items-center gap-6`}>
                <ScoreRing score={analysis.matchScore} />
                <div className="flex-1 w-full space-y-3">
                  <div>
                    <p className="flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      <Sparkles size={11} className="text-[#f99d1c]" /> {analysis.engine === "gemini" ? "AI resume match" : "Resume match · keyword based"}
                    </p>
                    <p className="text-base font-bold text-[#11253e]">{analysis.verdict}</p>
                  </div>
                  <ScoreBar label="Technical skills" score={analysis.technicalScore} />
                  <ScoreBar label="Experience" score={analysis.experienceScore} />
                  <ScoreBar label="Education" score={analysis.educationScore} />
                </div>
              </section>

              <section className={`rounded-2xl border p-5 ${analysis.eligible ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"}`}>
                <h4 className="text-sm font-bold text-[#11253e] mb-1">Recommendation</h4>
                <p className="text-[13px] text-gray-700">{analysis.recommendation}</p>
              </section>

              <section className={CARD}>
                <h4 className="flex items-center gap-2 text-sm font-bold text-[#11253e] mb-3"><Sparkles size={15} className="text-[#f99d1c]" /> Key strengths</h4>
                {analysis.strengths.length === 0 && <p className="text-xs text-gray-400">No strengths found for this role.</p>}
                <ul className="space-y-2.5">
                  {analysis.strengths.map((s) => (
                    <li key={s} className="flex items-start gap-2.5 text-[13px] text-gray-700">
                      <span className="w-4 h-4 mt-0.5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={10} strokeWidth={3} /></span>
                      {s.replace(/^Resume shows /, "")}
                    </li>
                  ))}
                </ul>
              </section>

              <div key={`${application._id}-${analysis.job.slug}`} className="grid sm:grid-cols-2 gap-4 items-start">
                <SkillList title="Matching skills" skills={analysis.matchingSkills} matched />
                <SkillList title="Missed skills" skills={analysis.missingSkills} matched={false} />
              </div>

              <section className={`${CARD} grid sm:grid-cols-2 gap-4`}>
                <div>
                  <h4 className="text-sm font-bold text-[#11253e] mb-1">Experience</h4>
                  <p className="text-xs leading-relaxed text-gray-500">{analysis.experienceNote}</p>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#11253e] mb-1">Education</h4>
                  <p className="text-xs leading-relaxed text-gray-500">{analysis.educationNote}</p>
                </div>
              </section>
            </>
          )}
        </div>

        <footer className="bg-white border-t border-gray-100 px-5 sm:px-6 py-3.5 flex flex-wrap items-center gap-2">
          {resumeUrl && (
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-[#11253e] border border-gray-200 rounded-xl px-4 py-2.5 hover:bg-gray-50">
              <FileText size={14} /> View Resume
            </a>
          )}
          <button
            onClick={scheduleInterview}
            disabled={!analysis?.eligible}
            title={analysis?.eligible ? "Opens RecruitPro to schedule this candidate" : "Available only for eligible candidates"}
            className="flex items-center gap-1.5 text-xs font-bold rounded-xl px-4 py-2.5 bg-[#f99d1c] text-[#11253e] hover:bg-[#e58b0f] disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
          >
            <Calendar size={14} /> Schedule Interview
          </button>
        </footer>
      </div>
    </div>
  );
}
