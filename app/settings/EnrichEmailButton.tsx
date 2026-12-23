"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function EnrichEmailButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/enrich-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 20 }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Email enrichment failed");
      setMessage(`Checked ${data.checked}; found ${data.updated} public emails; ${data.skipped} had none`);
      router.refresh();
    } catch (error: any) {
      setMessage(error.message || "Email enrichment failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
      >
        {busy ? "Finding public emails…" : "Find missing emails"}
      </button>
      {message && <p className="text-xs text-gray-600">{message}</p>}
    </div>
  );
}
