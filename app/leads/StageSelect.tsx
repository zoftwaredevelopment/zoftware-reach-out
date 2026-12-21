"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const STAGES = [
  { value: "prospect", label: "prospect" },
  { value: "contacted", label: "contacted" },
  { value: "replied", label: "replied" },
  { value: "meeting", label: "met" },
  { value: "client", label: "client" },
  { value: "disqualified", label: "disqualified" },
  { value: "unreachable", label: "unreachable" },
] as const;

/** Explicit colors — avoid gray-* utilities remapped by global dark theme. */
const stageColors: Record<string, string> = {
  prospect: "bg-slate-700 text-white border-slate-500",
  contacted: "bg-sky-700 text-white border-sky-500",
  replied: "bg-emerald-700 text-white border-emerald-500",
  meeting: "bg-violet-700 text-white border-violet-500",
  client: "bg-teal-700 text-white border-teal-500",
  disqualified: "bg-red-800 text-white border-red-600",
  unreachable: "bg-orange-800 text-white border-orange-600",
};

export function StageSelect({
  leadId,
  currentStage,
}: {
  leadId: string;
  currentStage: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [stage, setStage] = useState(currentStage);
  const [saving, setSaving] = useState(false);

  const onChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    const prev = stage;
    setStage(next);
    setSaving(true);

    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("zoftware_leads")
        .update({
          stage: next,
          updated_at: now,
          ...(next === "meeting" || next === "contacted" || next === "replied"
            ? { last_contacted_at: now }
            : {}),
        })
        .eq("id", leadId);

      if (error) {
        setStage(prev);
        alert(error.message);
        return;
      }

      if (next === "meeting") {
        await supabase.from("zoftware_interactions").insert({
          lead_id: leadId,
          type: "call",
          message_content: "15-minute scoping call completed",
          sent_at: now,
          notes: "scoping_call_confirmed",
        });
      }

      router.refresh();
    } catch (err: any) {
      setStage(prev);
      alert(err.message || "Failed to update stage");
    } finally {
      setSaving(false);
    }
  };

  return (
    <select
      value={stage}
      onChange={onChange}
      disabled={saving}
      className={`text-xs font-semibold rounded-full px-2.5 py-1 border appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3ecef7] ${
        stageColors[stage] || "bg-slate-700 text-white border-slate-500"
      } ${saving ? "opacity-50" : ""}`}
      style={{ colorScheme: "dark" }}
    >
      {STAGES.map((s) => (
        <option key={s.value} value={s.value} className="bg-slate-800 text-white">
          {s.label}
        </option>
      ))}
    </select>
  );
}
