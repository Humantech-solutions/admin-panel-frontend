"use client";

import { useState } from "react";
import { Mail, Send, X } from "lucide-react";
import { API_BASE_URL } from "@/config/api";

interface SendEmailModalProps {
  recipient: { _id: string; name: string; email: string; subject?: string };
  companyName?: string;
  onClose: () => void;
  onSent?: () => void;
}

export default function SendEmailModal({ recipient, companyName, onClose, onSent }: SendEmailModalProps) {
  const signature = companyName ? `${companyName} Team` : "Our Team";
  const [subject, setSubject] = useState(`Re: ${recipient.subject || "Your inquiry"}`);
  const [message, setMessage] = useState(`Hi ${recipient.name},\n\n\n\nBest regards,\n${signature}`);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const mailtoLink = `mailto:${recipient.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      const token = sessionStorage.getItem("adminToken");
      const response = await fetch(`${API_BASE_URL}/api/contact/${recipient._id}/send-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, message }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Email could not be sent.");
      }
      setSent(true);
      onSent?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Email could not be sent.");
    } finally {
      setSending(false);
    }
  };

  const inputClass =
    "w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-[#11253e] focus:outline-none focus:ring-2 focus:ring-[#f99d1c]/20 focus:border-[#f99d1c]";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#11253e]/60 backdrop-blur-sm">
      <form onSubmit={handleSend} className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#f99d1c] rounded-2xl flex items-center justify-center text-white shrink-0">
              <Mail size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-[#11253e]">Send Email</h2>
              <p className="text-xs text-gray-400 truncate">To: {recipient.name} ({recipient.email})</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 hover:text-[#11253e]" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {sent ? (
          <div className="p-8 text-center text-sm font-bold text-emerald-600">Email sent to {recipient.email}</div>
        ) : (
          <div className="p-6 space-y-4 overflow-y-auto">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#11253e]">Recipient Email</span>
              <input type="email" value={recipient.email} readOnly className={`${inputClass} bg-gray-50 text-gray-500`} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#11253e]">Subject</span>
              <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={200} className={inputClass} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-[#11253e]">Message</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={10000} rows={9} className={inputClass} />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        )}

        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between gap-3 flex-wrap">
          {sent ? (
            <button type="button" onClick={onClose} className="ml-auto px-5 py-2.5 bg-[#11253e] text-white text-sm font-bold rounded-xl">
              Done
            </button>
          ) : (
            <>
              <a href={mailtoLink} className="px-4 py-2.5 bg-white border border-gray-200 text-[#11253e] text-sm font-bold rounded-xl hover:border-[#f99d1c] flex items-center gap-2">
                <Send size={14} /> Open Mail App
              </a>
              <div className="flex gap-3">
                <button type="button" onClick={onClose} className="px-4 py-2.5 bg-white border border-gray-200 text-gray-600 text-sm font-bold rounded-xl">
                  Cancel
                </button>
                <button type="submit" disabled={sending} className="px-5 py-2.5 bg-[#f99d1c] hover:bg-[#e58b0f] text-[#11253e] text-sm font-bold rounded-xl flex items-center gap-2 disabled:opacity-60">
                  <Send size={14} /> {sending ? "Sending..." : "Send Email"}
                </button>
              </div>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
