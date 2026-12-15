"use client";

import { useState } from "react";
import { buildLinkedInOpenUrl } from "@/lib/messaging/linkedin";

interface LinkedInLinkProps {
  url: string | null | undefined;
  label?: string;
  message?: string | null;
  onOpen?: (draft: string | null) => void;
}

export function LinkedInLink({
  url,
  label,
  message,
  onOpen,
}: LinkedInLinkProps) {
  const [copied, setCopied] = useState(false);
  const href = buildLinkedInOpenUrl(url);

  if (!href) {
    return <span className="text-gray-400">{label || "No LinkedIn"}</span>;
  }

  const handleOpen = () => {
    onOpen?.(message?.trim() || null);
  };

  const handleCopy = async () => {
    if (!message?.trim()) return;
    try {
      await navigator.clipboard.writeText(message.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleOpen}
        className="text-blue-700 font-medium hover:underline"
        title="Open LinkedIn profile — paste the generated message there"
      >
        {label || "Open LinkedIn"}
      </a>
      {message?.trim() && (
        <button
          type="button"
          onClick={handleCopy}
          className="text-xs px-2 py-0.5 rounded border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100"
        >
          {copied ? "Copied ✓" : "Copy message"}
        </button>
      )}
    </span>
  );
}
