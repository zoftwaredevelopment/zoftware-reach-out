"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { StageSelect } from "./StageSelect";
import { LeadRowActions } from "./LeadRowActions";

export type MobileLead = {
  id: string;
  stage: string;
  last_contacted_at: string | null;
  companyName: string | null;
  city: string | null;
  industry: string | null;
  website: string | null;
  phone: string | null;
  email: string | null;
  contactName: string | null;
  contactRole: string | null;
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch {
    return "—";
  }
}

export function LeadsMobileStack({ leads }: { leads: MobileLead[] }) {
  const [queue, setQueue] = useState(leads);
  const [exitingId, setExitingId] = useState<string | null>(null);

  const dismissAfterSend = useCallback((id: string) => {
    setExitingId(id);
    window.setTimeout(() => {
      setQueue((prev) => prev.filter((l) => l.id !== id));
      setExitingId(null);
    }, 320);
  }, []);

  if (queue.length === 0) {
    return (
      <div className="md:hidden rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-8 text-center">
        <p className="text-slate-300 text-sm">All caught up on this list.</p>
        <p className="text-slate-500 text-xs mt-1">Refresh or clear filters for more leads.</p>
      </div>
    );
  }

  return (
    <div className="md:hidden space-y-3">
      {queue.map((lead) => {
        const isExiting = exitingId === lead.id;
        const website = lead.website;
        return (
          <div
            key={lead.id}
            className={`rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-4 space-y-3 transition-all duration-300 ease-out ${
              isExiting
                ? "opacity-0 translate-x-full scale-95 pointer-events-none"
                : "opacity-100 translate-x-0 scale-100"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/leads/${lead.id}`}
                  className="text-base font-semibold text-[#3ecef7] hover:underline break-words"
                >
                  {lead.companyName || "—"}
                </Link>
                <p className="text-xs text-slate-400 mt-0.5">
                  {[lead.city, lead.industry].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="shrink-0">
                <StageSelect leadId={lead.id} currentStage={lead.stage} />
              </div>
            </div>

            {(lead.contactName || lead.contactRole) && (
              <p className="text-sm text-slate-300">
                {lead.contactName || "—"}
                {lead.contactRole ? (
                  <span className="text-slate-500"> · {lead.contactRole}</span>
                ) : null}
              </p>
            )}

            {website ? (
              <a
                href={website.startsWith("http") ? website : `https://${website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#3ecef7] hover:underline break-all block"
              >
                {String(website).replace(/^https?:\/\//i, "")}
              </a>
            ) : null}

            <div className="flex flex-col gap-2 pt-1 border-t border-white/5">
              <span className="text-xs text-slate-500">
                Last contact: {formatDate(lead.last_contacted_at)}
              </span>
              <LeadRowActions
                leadId={lead.id}
                phone={lead.phone}
                email={lead.email}
                companyName={lead.companyName}
                contactName={lead.contactName}
                onSentConfirmed={() => dismissAfterSend(lead.id)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
