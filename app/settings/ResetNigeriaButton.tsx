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
      "Delete ALL Zoftware leads, companies, contacts, messages, and follow-ups, then pull fresh Lagos/Nigeria leads?"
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
        setError(`Cleared pipeline (including follow-ups), but ingest had an issue: ${data.ingestError}`);
      } else {
        const inserted = Array.isArray(data.summaries)
          ? data.summaries.reduce(
              (n: number, s: { inserted?: number }) => n + (s.inserted || 0),
              0
            )
          : 0;
        setResult(
          `Cleared leads + follow-ups. Region: Nigeria / Lagos. New leads: ${inserted}.`
        );
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    }

    setLoading(false);
  };

  return (
    <div className="space-y-2 max-w-sm">
      <button
        type="button"
        onClick={handleReset}
        disabled={loading}
        className="w-full sm:w-auto px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-semibold shadow"
      >
        {loading ? "Clearing & ingesting…" : "Reset → Nigeria leads"}
      </button>
      <p className="text-xs text-gray-500">
        Wipes leads, follow-ups, companies, contacts, then runs Lagos ingest. Phone-friendly.
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && <p className="text-sm text-green-600">{result}</p>}
    </div>
  );
}
