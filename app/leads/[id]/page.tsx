"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { WhatsAppPhoneLink } from "./WhatsAppPhoneLink";
import { EmailFallbackLink } from "./EmailFallbackLink";
import { LinkedInLink } from "./LinkedInLink";
import { SendConfirmBar } from "../SendConfirmBar";
import { EditDetailsBar } from "./EditDetailsBar";

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [lead, setLead] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [disapproving, setDisapproving] = useState(false);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [messageError, setMessageError] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState("");
  const [replySaving, setReplySaving] = useState(false);
  const [chatHistoryInput, setChatHistoryInput] = useState("");
  const [chatHistorySaving, setChatHistorySaving] = useState(false);
  const [chatHistoryResult, setChatHistoryResult] = useState<{
    added: number;
    total: number;
    already: number;
  } | null>(null);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [contactMethod, setContactMethod] = useState<
    "linkedin" | "email" | "phone" | "whatsapp"
  >("linkedin");
  const [pendingSend, setPendingSend] = useState<{
    channel: "linkedin" | "email" | "whatsapp";
    text: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchLead = async () => {
      const resolvedParams = await params;
      const { data, error } = await supabase
        .from("zoftware_leads")
        .select("*, zoftware_companies(*), zoftware_contacts(*)")
        .eq("id", resolvedParams.id)
        .single();

      if (!isMounted) return;

      if (error || !data) {
        router.push("/leads");
        return;
      }

      setLead(data);

      const { data: intData } = await supabase
        .from("zoftware_interactions")
        .select("*")
        .eq("lead_id", resolvedParams.id)
        .order("created_at", { ascending: true });

      if (intData) {
        setInteractions(intData);
      }

      setLoading(false);
    };

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!isMounted) return;
      if (!user) {
        router.push("/login");
        return;
      }
      fetchLead();
    });

    return () => {
      isMounted = false;
    };
  }, [router, supabase, params]);

  if (loading) return <div className="p-8">Loading...</div>;
  if (!lead) return null;

  const company = lead.zoftware_companies as any;
  const contact = lead.zoftware_contacts as any;

  const linkedinUrl =
    contact?.linkedin_url || company?.linkedin_url || null;

  const handleGenerateMessage = async (
    stage: string
  ): Promise<string | null> => {
    setGenerating(true);
    setMessageError(null);
    try {
      const res = await fetch("/api/generate-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: lead.id, stage }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate message");
      }
      const data = await res.json();
      const content = data.message?.content?.trim() || data.content?.trim();
      if (!content) throw new Error("Empty message returned");
      setGeneratedMessage(content);
      return content;
    } catch (err: any) {
      setMessageError(err.message || "Could not generate message");
      return null;
    } finally {
      setGenerating(false);
    }
  };

  const disapprove = async () => {
    if (!window.confirm("Disapprove this lead?")) return;
    setDisapproving(true);
    try {
      const res = await fetch("/api/disapprove-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: lead.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed");
        return;
      }
      router.push("/leads");
    } finally {
      setDisapproving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <Link href="/leads" className="text-blue-600 text-sm">
        ← Back to Leads
      </Link>
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4">
        <h1 className="text-2xl font-bold text-gray-900">{company?.name}</h1>
        <button
          onClick={disapprove}
          disabled={disapproving}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm font-medium self-start"
        >
          {disapproving ? "Removing…" : "Disapprove lead"}
        </button>
      </div>

      <EditDetailsBar
        lead={lead}
        company={company}
        contact={contact}
        onUpdated={({ lead: nextLead }) => {
          setLead(nextLead);
        }}
      />

      <div className="grid grid-cols-2 gap-4 text-sm mb-6">
        <div>
          <span className="font-medium">Industry:</span> {company?.industry || "—"}
        </div>
        <div>
          <span className="font-medium">Location:</span> {company?.city}, {company?.state}
        </div>
        <div>
          <span className="font-medium">LinkedIn:</span>{" "}
          <LinkedInLink
            url={linkedinUrl}
            label={linkedinUrl ? "Open profile" : undefined}
            message={generatedMessage}
            onOpen={(draft) => {
              setContactMethod("linkedin");
              if (draft) {
                setPendingSend({ channel: "linkedin", text: draft });
                setGeneratedMessage(draft);
              }
            }}
          />
        </div>
        <EmailFallbackLink
          key={lead.id}
          leadId={lead.id}
          onOpen={() => {
            setContactMethod("email");
            if (generatedMessage) {
              setPendingSend({ channel: "email", text: generatedMessage });
            }
          }}
        />
        <div>
          <span className="font-medium">Website:</span>{" "}
          {company?.website ? (
            <a
              href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {company.website}
            </a>
          ) : (
            "—"
          )}
        </div>
        <div className="col-span-2 border-t pt-3 mt-1">
          <span className="font-medium text-gray-600">Phone:</span>{" "}
          {company?.phone || contact?.phone ? (
            <WhatsAppPhoneLink
              phone={contact?.phone || company?.phone}
              message={generatedMessage}
              onGenerateMessage={() => handleGenerateMessage("initial")}
              onOpen={(draft) => {
                setContactMethod("whatsapp");
                setPendingSend({ channel: "whatsapp", text: draft });
                setGeneratedMessage(draft);
              }}
              onError={setMessageError}
            />
          ) : (
            "—"
          )}
        </div>
      </div>

      {pendingSend && (
        <SendConfirmBar
          leadId={lead.id}
          channel={pendingSend.channel}
          messageText={pendingSend.text}
          onDone={() => {
            setPendingSend(null);
            setLead((prev: any) => ({
              ...prev,
              stage: prev.stage === "prospect" ? "contacted" : prev.stage,
              last_contacted_at: new Date().toISOString(),
            }));
          }}
          onDismiss={() => setPendingSend(null)}
        />
      )}

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Contact</h2>
        {contact ? (
          <div className="space-y-2 text-sm">
            <div>
              <span className="font-medium">Name:</span> {contact.name || "—"}
            </div>
            <div>
              <span className="font-medium">Role:</span> {contact.role || "—"}
            </div>
            <div>
              <span className="font-medium">Email:</span> {contact.email || "—"}
            </div>
            <div>
              <span className="font-medium">LinkedIn:</span>{" "}
              <LinkedInLink
                url={contact.linkedin_url || company?.linkedin_url}
                message={generatedMessage}
                onOpen={(draft) => {
                  setContactMethod("linkedin");
                  if (draft) {
                    setPendingSend({ channel: "linkedin", text: draft });
                    setGeneratedMessage(draft);
                  }
                }}
              />
            </div>
          </div>
        ) : (
          <p className="text-gray-500">No contact — use Edit details to add one</p>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-2">Generate message</h2>
        <div className="flex flex-wrap gap-3 mb-4">
          {["initial", "follow_up_1", "follow_up_2"].map((stage) => (
            <button
              key={stage}
              onClick={() => handleGenerateMessage(stage)}
              disabled={generating}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
            >
              {generating ? "Generating…" : stage.replace("_", " ")}
            </button>
          ))}
        </div>
        {messageError && <p className="text-sm text-red-500 mb-2">{messageError}</p>}
        {generatedMessage && (
          <div className="p-4 bg-gray-50 rounded border border-gray-200">
            <p className="text-sm text-gray-800 whitespace-pre-wrap mb-3">{generatedMessage}</p>
            <button
              onClick={() => navigator.clipboard.writeText(generatedMessage)}
              className="text-xs text-blue-600 hover:underline"
            >
              Copy to clipboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
