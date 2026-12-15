/**
 * Extract a company or personal LinkedIn URL from a public website homepage.
 * No LinkedIn API — only reads what the business publishes on its own site
 * (footer social links, JSON-LD, raw anchors).
 */

const LINKEDIN_HREF =
  /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in|school)\/[a-zA-Z0-9\-_%]+\/?/gi;

const LINKEDIN_PATH =
  /(?:href|content)=["'](\/?(?:company|in)\/[a-zA-Z0-9\-_%]+\/?)["']/gi;

function cleanUrl(raw: string): string | null {
  try {
    let u = raw.trim().replace(/[.,;)]+$/, "");
    if (u.startsWith("//")) u = `https:${u}`;
    if (u.startsWith("/")) u = `https://www.linkedin.com${u}`;
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    const parsed = new URL(u);
    if (!parsed.hostname.includes("linkedin.com")) return null;
    // Prefer company pages over personal profiles when both exist
    const path = parsed.pathname.replace(/\/$/, "");
    if (!/^\/(company|in|school)\//i.test(path)) return null;
    parsed.hostname = "www.linkedin.com";
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

function scoreLinkedIn(url: string): number {
  // company pages are more useful for cold outreach at company level
  if (/\/company\//i.test(url)) return 3;
  if (/\/school\//i.test(url)) return 2;
  if (/\/in\//i.test(url)) return 1;
  return 0;
}

export async function findLinkedInOnWebsite(
  website: string,
  timeoutMs = 8000,
): Promise<string | null> {
  let url = website.trim();
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ZoftwareReachOut/1.0; +https://zoftwaredevelopment.com)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    // Cap parse size
    const slice = html.slice(0, 400_000);

    const found = new Map<string, number>();

    for (const m of slice.matchAll(LINKEDIN_HREF)) {
      const cleaned = cleanUrl(m[0]);
      if (cleaned) found.set(cleaned, Math.max(found.get(cleaned) || 0, scoreLinkedIn(cleaned)));
    }

    for (const m of slice.matchAll(LINKEDIN_PATH)) {
      const cleaned = cleanUrl(m[1]);
      if (cleaned) found.set(cleaned, Math.max(found.get(cleaned) || 0, scoreLinkedIn(cleaned)));
    }

    if (found.size === 0) return null;

    // Highest score first; stable among ties
    const ranked = [...found.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return ranked[0][0];
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
