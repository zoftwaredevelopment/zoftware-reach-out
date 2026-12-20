/** Mailto subject for Zoftware Development outreach (websites & online stores). */
export function buildOutreachEmailSubject(opts: {
  companyName?: string | null;
  contactName?: string | null;
  stage?: "initial" | "follow_up_1" | "follow_up_2" | "follow_up_3" | string;
  isFollowUpTemplate?: boolean;
}): string {
  const company = (opts.companyName || "").trim();
  const contact = (opts.contactName || "").trim().split(/\s+/)[0] || "";
  const stage = opts.stage || "initial";
  const isFu =
    opts.isFollowUpTemplate ||
    stage === "follow_up_1" ||
    stage === "follow_up_2" ||
    stage === "follow_up_3";

  if (isFu) {
    if (company && contact) return `${contact} — following up on your website at ${company}`;
    if (company) return `Following up — website / store for ${company}`;
    return "Following up — Zoftware Development";
  }

  if (company && contact) {
    return `${contact}, website & online store for ${company}`;
  }
  if (company) {
    return `Website & online store for ${company}`;
  }
  return "Website & online store — Zoftware Development";
}
