"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function EnrichLinkedInButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/enrich-linkedin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 40 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Enrichment failed");
      setMsg(
        `Checked ${data.checked}, found LinkedIn on ${data.updated}, skipped ${data.skipped}`
      );
      router.refresh();
    } catch (e: any) {
      setMsg(e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        {busy ? "Scanning websites…" : "Find LinkedIn from websites"}
      </button>
      {msg && <p className="text-xs text-gray-600 max-w-xs text-right">{msg}</p>}
    </div>
  );
}
