import type { Company, Contact, MessageStage } from "@/lib/types";

/** Bump when prompt product rules change so caches can invalidate. */
export const MESSAGING_PROMPT_VERSION = "2026-12-22-linkedin-v2";

export function buildMessagePrompt(
  company: Company,
  contact: Contact | null,
  stage: MessageStage,
  conversationHistory?: string,
): string {
  const contactName = contact?.name || "there";
  const contactRole = contact?.role || "decision-maker";
  const industry = company.industry || "business";

  const stageContext = {
    initial:
      "First LinkedIn outreach (connection note or first message). Introduce Zoftware Development and ask about their website or online store needs.",
    follow_up_1:
      "Follow-up ~1 week after initial LinkedIn message. Remind them of the value proposition briefly.",
    follow_up_2:
      "Follow-up ~1 week after first follow-up. Add a specific pain point relevant to their industry. Do NOT invent case studies or claim Zoftware Development has worked with specific companies.",
    follow_up_3:
      "Final follow-up. Keep it brief and professional.",
    breakup:
      "Breakup after no response. Politely close and leave the door open.",
    re_engagement:
      "Re-engagement after 2+ weeks of silence. Reference a new angle or insight without inventing facts.",
  };

  const historySection = conversationHistory
    ? `\nPrevious conversation:\nThe lead replied: "${conversationHistory}"\nUse their actual response to craft a relevant, personalized reply. Do not ignore what they said.\n`
    : "";

  return `Generate a LinkedIn outreach message for ${contactName} (${contactRole}) at ${company.name}, a ${industry} business in ${company.city || "Lagos"}.

Stage: ${stage}
Context: ${stageContext[stage]}
${historySection}Requirements:
- Primary channel is LinkedIn (connection request note or direct message). Keep under 280 characters when possible; hard max 400.
- Friendly, professional Nigerian English
- Reference their industry (${industry}) for tone only
- Always say "Zoftware Development" — never "Zoftware Development Resourcing"
- Introduce as "Mishael" from Zoftware Development in the body — no "-Mishael" sign-off
- Natural greeting; never gendered salutations
- NEVER include a prospect-name placeholder or merge tag such as [first name], [First Name], [name], or {{first_name}}. These messages must be ready to send, not fill-in-the-blank templates.
- If the contact name is known, use their actual first name naturally. If it is unknown, simply say "Hi" or omit the name entirely. Never ask the user to fill in a name.
- Introducing yourself with "Hi, I'm Mishael from Zoftware Development" is perfectly fine.
- Clear low-pressure CTA (e.g. free 20-minute scoping call or homepage concept)
- Avoid "I hope this message finds you well"
- Do NOT invent claims about their team, growth, or open projects
- Do NOT use "[industry] businesses like [X]" — prefer "Lagos businesses" if needed
- Company name exactly as given
- No phone-number templates; this is not WhatsApp

Return JSON: { "content": "message text", "variant": "A" }`;
}

export function buildEmailPrompt(company: Company, contact: Contact | null): string {
  const contactName = contact?.name || "there";
  const industry = company.industry || "business";

  return `Write an initial outreach email to ${contactName} at ${company.name}, a ${industry} business in ${company.city || "Lagos"}.

Requirements:
- Subject: clear, natural, under 70 characters, no clickbait
- Body: 80–120 words plain text, friendly and professional
- Greet naturally and introduce Mishael from Zoftware Development
- NEVER include prospect-name placeholders or merge tags such as [first name], [First Name], [name], or {{first_name}}. If the contact name is unavailable, use "Hi" without a name or omit the greeting. This must be a ready-to-send email, not a template.
- Ask about their current website or online store needs; clear low-pressure CTA
- Industry is context only — do not claim existing clients in that industry
- Do not invent growth, vacancies, or case studies
- Company name exactly as supplied
- Nigerian English
- End with a simple sign-off, then "Mishael" on one line and "Zoftware Development" on the next

Return JSON: { "subject": "email subject", "body": "plain text email body" }`;
}
