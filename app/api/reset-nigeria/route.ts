import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { runIngestion } from "@/lib/ingestion/google-places";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

/**
 * Authenticated: wipe entire zoftware pipeline (leads + follow-ups + history),
 * seed Lagos searches, run Google Places ingest.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Full wipe — follow-ups live on leads (next_follow_up_at) + interactions
  const tables = [
    "zoftware_interactions",
    "zoftware_messages",
    "zoftware_leads",
    "zoftware_contacts",
    "zoftware_companies",
    "zoftware_ingestion_runs",
  ] as const;

  for (const table of tables) {
    const { error } = await admin
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      console.error(`reset-nigeria: failed clearing ${table}:`, error.message);
      return NextResponse.json(
        { error: `Failed clearing ${table}: ${error.message}` },
        { status: 500 }
      );
    }
  }

  // Deactivate non-Nigeria searches
  await admin
    .from("zoftware_saved_searches")
    .update({ is_active: false })
    .not("city", "ilike", "%Nigeria%");

  const searches = [
    {
      label: "Cleaning services Lagos",
      industry: "cleaning",
      city: "Lagos, Nigeria",
      keywords: ["cleaning service", "cleaners", "house cleaning", "commercial cleaning"],
      is_active: true,
    },
    {
      label: "Contractors Lagos",
      industry: "contractor",
      city: "Lagos, Nigeria",
      keywords: ["general contractor", "home renovation", "handyman"],
      is_active: true,
    },
    {
      label: "Fitness studios Lagos",
      industry: "fitness",
      city: "Lagos, Nigeria",
      keywords: ["gym", "fitness studio", "personal trainer"],
      is_active: true,
    },
    {
      label: "Salons Lagos",
      industry: "salon",
      city: "Lagos, Nigeria",
      keywords: ["hair salon", "barbershop", "beauty salon"],
      is_active: true,
    },
    {
      label: "Retail Lagos",
      industry: "retail",
      city: "Lagos, Nigeria",
      keywords: ["boutique", "retail store", "fashion store"],
      is_active: true,
    },
  ];

  for (const s of searches) {
    const { data: existing } = await admin
      .from("zoftware_saved_searches")
      .select("id")
      .eq("label", s.label)
      .maybeSingle();
    if (existing?.id) {
      await admin.from("zoftware_saved_searches").update(s).eq("id", existing.id);
    } else {
      await admin.from("zoftware_saved_searches").insert(s);
    }
  }

  let summaries = null;
  let ingestError = null;
  try {
    summaries = await runIngestion();
  } catch (e: any) {
    ingestError = e?.message || String(e);
  }

  return NextResponse.json({
    success: true,
    cleared: true,
    clearedFollowUps: true,
    region: "Nigeria / Lagos",
    summaries,
    ingestError,
  });
}
