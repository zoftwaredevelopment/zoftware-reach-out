"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ResetNigeriaButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async () => {
    const ok = window.confirm(
      "This deletes ALL current Zoftware leads, companies, and contacts, then pulls fresh Lagos/Nigeria leads. Continue?"
    );
    if (!ok) return;

    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch("/api/reset-nigeria", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Failed (${res.status})`);
      }
      if (data.ingestError) {
        setError(`Cleared, but ingest had an issue: ${data.ingestError}`);
      } else {
        const inserted = Array.isArray(data.summaries)
          ? data.summaries.reduce(
              (n: number, s: { inserted?: number }) => n + (s.inserted || 0),
              0
            )
          : 0;
        setResult(
          `Done. Region: ${data.region || "Nigeria / Lagos"}. New leads inserted: ${inserted}.`
        );
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }

    setLoading(false);
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleReset}
        disabled={loading}
        className="px-4 py-2 bg-[#0e96bc] text-white rounded-lg hover:bg-[#0d7696] disabled:opacity-50 text-sm font-medium"
      >
        {loading ? "Clearing & ingesting…" : "Reset → Nigeria leads"}
      </button>
      <p className="text-xs text-gray-500">
        Wipes the pipeline and runs Google Places for Lagos. Works on phone — no console.
      </p>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {result && <p className="text-sm text-[#7deb7d]">{result}</p>}
    </div>
  );
}
