import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { enrichMissingEmails } from "@/lib/ingestion/google-places";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const limit = Math.min(Math.max(Number(body?.limit) || 20, 1), 40);

  try {
    const result = await enrichMissingEmails(limit);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Email enrichment failed" },
      { status: 500 }
    );
  }
}
