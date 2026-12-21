"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const BLOCKED_BUBBLE_PHRASES = [
  "follow-up sent",
  "follow up sent",
  "email sent",
  "whatsapp message sent",
  "whatsapp reply received",
  "message sent",
  "15-minute scoping call",
  "scoping call completed",
];

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${dd}/${mm}/${yyyy}, ${hh}:${min}`;
  } catch {
    return "";
  }
}

function isFromMe(int: any) {
  if (int.notes === "email_client_paste") return false;
  const t = (int.type || "").toLowerCase();
  if (t === "whatsapp_reply" || t === "email_reply" || t === "linkedin_reply")
    return false;
  if (
    t === "whatsapp_sent" ||
    t === "email" ||
    t === "call" ||
    t === "linkedin_sent"
  )
    return true;
  if (t.includes("sent") || t.includes("outbound")) return true;
  if (int.notes === "follow_up_confirmed") return true;
  if (t === "note") return false;
  return false;
}

function getBubbleText(int: any) {
  const raw = (int.reply_content || "").trim();
  if (raw) return raw;
  return (int.message_content || "").trim();
}

function shouldShowBubble(int: any) {
  if (int.notes === "follow_up_confirmed") return false;
  const text = getBubbleText(int);
  if (!text) return false;
  const lower = text.toLowerCase();
  if (BLOCKED_BUBBLE_PHRASES.some((b) => lower === b || lower.startsWith(b))) {
    return false;
  }
  if (/^whatsapp (message sent|reply received)/i.test(text)) return false;
  return true;
}

export function ConversationHistory({
  leadId,
  interactions: initial,
}: {
  leadId: string;
  interactions: any[];
}) {
  const supabase = createClient();
  const [interactions, setInteractions] = useState(initial || []);
  const [historyMode, setHistoryMode] = useState<"whatsapp" | "email">("whatsapp");
  const [emailSpeaker, setEmailSpeaker] = useState<"us" | "client">("us");
  const [chatHistoryInput, setChatHistoryInput] = useState("");
  const [chatHistorySaving, setChatHistorySaving] = useState(false);
  const [chatHistoryResult, setChatHistoryResult] = useState<{
    added: number;
    total: number;
    already: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    const { data } = await supabase
      .from("zoftware_interactions")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: true });
    if (data) setInteractions(data);
  };

  const saveChatHistory = async () => {
    if (!chatHistoryInput.trim()) return;
    setChatHistorySaving(true);
    setChatHistoryResult(null);
    setError(null);
    try {
      const payload: any = {
        lead_id: leadId,
        chat_history: chatHistoryInput.trim(),
        outreach_method: historyMode === "email" ? "email" : "whatsapp",
      };
      if (historyMode === "email") {
        payload.email_mode = true;
        payload.speaker = emailSpeaker === "us" ? "zoftware" : "client";
      }
      const res = await fetch("/api/log-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to log history");
      }
      const data = await res.json();
      setChatHistoryResult({
        added: data.added ?? 0,
        total: data.total_parsed ?? 0,
        already: data.already_recorded ?? 0,
      });
      setChatHistoryInput("");
      await refresh();
    } catch (e: any) {
      setError(e.message || "Import failed");
    } finally {
      setChatHistorySaving(false);
    }
  };

  const visible = interactions.filter(shouldShowBubble);

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
      <div className="p-6 border-b">
        <h2 className="text-lg font-semibold mb-1 text-gray-900">Conversation history</h2>
        <p className="text-sm text-gray-500">
          Logged sends and replies. Paste a WhatsApp export or email thread to import.
        </p>
      </div>

      <div className="p-6 min-h-[160px] max-h-[480px] overflow-y-auto bg-gray-50 space-y-3">
        {visible.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">No messages yet</p>
        ) : (
          visible.map((int) => {
            const mine = isFromMe(int);
            const text = getBubbleText(int);
            const when =
              formatTime(int.sent_at || int.replied_at || int.created_at || "");
            return (
              <div
                key={int.id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                    mine
                      ? "bg-blue-600 text-white rounded-br-md"
                      : "bg-white text-gray-900 border border-gray-200 rounded-bl-md"
                  }`}
                >
                  <p>{text}</p>
                  {when && (
                    <p
                      className={`text-[10px] mt-1 ${
                        mine ? "text-blue-100" : "text-gray-400"
                      }`}
                    >
                      {when}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="p-6 border-t space-y-4 bg-white">
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setHistoryMode("whatsapp")}
            className={`px-3 py-1.5 rounded text-sm font-medium border ${
              historyMode === "whatsapp"
                ? "bg-green-600 text-white border-green-600"
                : "bg-white text-gray-700 border-gray-300"
            }`}
          >
            WhatsApp mode
          </button>
          <button
            type="button"
            onClick={() => setHistoryMode("email")}
            className={`px-3 py-1.5 rounded text-sm font-medium border ${
              historyMode === "email"
                ? "bg-purple-600 text-white border-purple-600"
                : "bg-white text-gray-700 border-gray-300"
            }`}
          >
            Email mode
          </button>
        </div>

        {historyMode === "email" && (
          <div className="flex gap-2 items-center flex-wrap">
            <span className="text-xs text-gray-500">This paste is from:</span>
            <button
              type="button"
              onClick={() => setEmailSpeaker("us")}
              className={`px-3 py-1.5 rounded text-sm font-medium border ${
                emailSpeaker === "us"
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              Zoftware
            </button>
            <button
              type="button"
              onClick={() => setEmailSpeaker("client")}
              className={`px-3 py-1.5 rounded text-sm font-medium border ${
                emailSpeaker === "client"
                  ? "bg-gray-800 text-white border-gray-800"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              Client
            </button>
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-2">
            {historyMode === "whatsapp"
              ? "Paste full WhatsApp chat"
              : "Paste email body"}
          </h3>
          <textarea
            value={chatHistoryInput}
            onChange={(e) => setChatHistoryInput(e.target.value)}
            rows={7}
            placeholder={
              historyMode === "whatsapp"
                ? "[09/11/2026, 12:39:32] Mishael: ..."
                : "Paste the email body"
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono bg-transparent"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={saveChatHistory}
            disabled={chatHistorySaving || !chatHistoryInput.trim()}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
          >
            {chatHistorySaving ? "Importing…" : "Import into conversation"}
          </button>
          {chatHistoryResult && (
            <span className="text-sm text-gray-600">
              Parsed {chatHistoryResult.total} · Added {chatHistoryResult.added} ·
              Already had {chatHistoryResult.already}
            </span>
          )}
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    </div>
  );
}
