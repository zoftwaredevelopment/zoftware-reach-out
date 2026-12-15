import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { lead_id, follow_up_days = 7, contact_method = "linkedin" } = (await request.json()) as {
    lead_id: string;
    follow_up_days?: number;
    contact_method?: "linkedin" | "email" | "phone" | "whatsapp";
  };

  if (!lead_id) {
    return NextResponse.json({ error: "lead_id is required" }, { status: 400 });
  }

  const now = new Date();
  const nextFollowUp = new Date(now.getTime() + follow_up_days * 24 * 60 * 60 * 1000);

  const admin = createAdminClient();

  const { error: leadError } = await admin
    .from("zoftware_leads")
    .update({
      last_contacted_at: now.toISOString(),
      next_follow_up_at: nextFollowUp.toISOString(),
      stage: "contacted",
      updated_at: now.toISOString(),
    })
    .eq("id", lead_id);

  if (leadError) {
    return NextResponse.json({ error: leadError.message }, { status: 500 });
  }

  const interactionTypeMap: Record<string, string> = {
    linkedin: "linkedin_sent",
    email: "email",
    phone: "call",
    whatsapp: "whatsapp_sent",
  };
  const messageContentMap: Record<string, string> = {
    linkedin: "LinkedIn message sent",
    email: "Email sent",
    phone: "Phone call made",
    whatsapp: "WhatsApp message sent",
  };

  await admin.from("zoftware_interactions").insert({
    lead_id,
    type: interactionTypeMap[contact_method] || "linkedin_sent",
    message_content: messageContentMap[contact_method] || "Initial message sent",
    sent_at: now.toISOString(),
  });

  return NextResponse.json({
    success: true,
    last_contacted_at: now.toISOString(),
    next_follow_up_at: nextFollowUp.toISOString(),
  });
}
