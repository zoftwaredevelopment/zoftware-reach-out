/** Normalize a LinkedIn profile or company URL for opening in a new tab. */
export function normalizeLinkedInUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  let u = url.trim();

  // Bare handle → profile path
  if (!u.includes("linkedin.com") && !u.includes("/") && !u.includes(" ")) {
    u = `https://www.linkedin.com/in/${u.replace(/^@/, "")}`;
  }

  // Ensure protocol
  if (!/^https?:\/\//i.test(u)) {
    u = `https://${u}`;
  }

  try {
    const parsed = new URL(u);
    if (!parsed.hostname.includes("linkedin.com")) return null;
    // Force www for consistency
    if (parsed.hostname === "linkedin.com") {
      parsed.hostname = "www.linkedin.com";
    }
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function buildLinkedInOpenUrl(url: string | null | undefined): string | null {
  return normalizeLinkedInUrl(url);
}
