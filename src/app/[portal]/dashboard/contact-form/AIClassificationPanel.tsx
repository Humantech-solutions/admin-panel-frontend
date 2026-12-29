"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { API_BASE_URL } from "@/config/api";

export interface AIClassification {
  status?: "pending" | "done" | "failed";
  intent?: string;
  confidence?: number;
  reason?: string;
  suggestedCategory?: string;
  engine?: "gemini" | "rules";
}

export interface ClassifiedInquiry {
  _id: string;
  category: string;
  originalCategory?: string;
  originalFormName?: string;
  ai?: AIClassification;
  reviewRequired?: boolean;
  reviewStatus?: string;
  categoryCorrectedAt?: string;
}

// Stored value -> name shown in the sidebar
export const CATEGORY_LABELS: Record<string, string> = {
  Contact: "Contact Form",
  Client: "Clients Form",
  Footer: "Footer Contact Form",
  Industries: "Industries",
  Solutions: "Solutions",
  "Case Study": "Case Study",
  Blog: "Blog",
  Service: "Service",
  Career: "Career Contact",
  Other: "All Inquiries only",
};

const label = (value?: string) => (value ? CATEGORY_LABELS[value] || value : "-");

export default function AIClassificationPanel({
  inquiry,
  canEdit,
  onSaved,
}: {
  inquiry: ClassifiedInquiry;
  canEdit: boolean;
  onSaved: (changes: Partial<ClassifiedInquiry>) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const ai = inquiry.ai;

  const save = async (category?: string) => {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/contact/${inquiry._id}/classification`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
        },
        body: JSON.stringify(category ? { category } : {}),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.message);
      onSaved({
        category: data.contact.category,
        originalCategory: data.contact.originalCategory,
        reviewRequired: data.contact.reviewRequired,
        reviewStatus: data.contact.reviewStatus,
        categoryCorrectedAt: data.contact.categoryCorrectedAt,
      });
    } catch (err) {
      setError((err as Error).message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const status =
    ai?.status === "done"
      ? `${ai.intent} · ${ai.confidence}% confidence`
      : ai?.status === "pending"
      ? "Analysis in progress"
      : ai?.status === "failed"
      ? "Analysis failed"
      : "Not analysed (received before AI classification)";

  const rows = [
    ["Original form", label(inquiry.originalCategory || inquiry.category)],
    ["Form name sent", inquiry.originalFormName],
    ["Suggested", ai?.suggestedCategory && label(ai.suggestedCategory)],
    ["Assigned", label(inquiry.category)],
    ["Review", inquiry.reviewStatus],
  ];

  return (
    <div className="bg-[#f8f9fa] rounded-2xl p-5 border border-gray-100 space-y-3">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
        <Sparkles size={12} /> AI Classification
      </p>
      <p className="text-[#11253e] font-bold text-xs">{status}</p>
      {ai?.reason && (
        <p className="text-[11px] text-gray-500">
          {ai.reason} {ai.engine === "rules" ? "(keyword rules)" : ""}
        </p>
      )}
      <dl className="space-y-1">
        {rows.map(
          ([name, value]) =>
            value && (
              <div key={name} className="flex justify-between gap-3 text-[11px]">
                <dt className="text-gray-400">{name}</dt>
                <dd className="text-[#11253e] font-bold text-right break-all">{value}</dd>
              </div>
            )
        )}
      </dl>
      {canEdit && (
        <div className="space-y-2">
          <select
            value={inquiry.category}
            disabled={saving}
            onChange={(e) => save(e.target.value)}
            aria-label="Correct category"
            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-[#11253e] focus:outline-none focus:border-[#f99d1c] cursor-pointer"
          >
            {Object.entries(CATEGORY_LABELS).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
          {inquiry.reviewRequired && (
            <button
              onClick={() => save()}
              disabled={saving}
              className="w-full text-xs font-bold px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
            >
              Confirm category
            </button>
          )}
          {error && <p className="text-[11px] text-rose-600">{error}</p>}
        </div>
      )}
    </div>
  );
}
