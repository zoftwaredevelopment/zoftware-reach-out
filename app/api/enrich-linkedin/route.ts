import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { enrichMissingLinkedIn } from "@/lib/ingestion/google-places";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const limit = Math.min(Number(body?.limit) || 40, 100);

  try {
    const result = await enrichMissingLinkedIn(limit);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Enrichment failed" },
      { status: 500 }
    );
  }
}
