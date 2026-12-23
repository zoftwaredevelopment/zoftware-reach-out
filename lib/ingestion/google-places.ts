import { createAdminClient } from "@/lib/supabase/admin";
import type { Industry, SavedSearch } from "@/lib/types";
import { findLinkedInOnWebsite } from "./linkedin-from-website";
import { findPublicEmail } from "@/lib/messaging/email-finder";

export interface GooglePlaceResult {
  place_id: string;
  name: string;
  formatted_address: string;
  formatted_phone_number?: string;
  website?: string;
  types: string[];
  rating?: number;
  user_ratings_total?: number;
}

export interface IngestSummary {
  source: string;
  fetched: number;
  inserted: number;
  duplicates: number;
  failed: number;
  linkedin_found: number;
  emails_found: number;
  error: string | null;
}

const INDUSTRY_SEARCH_TERMS: Record<Industry, string[]> = {
  cleaning: ["cleaning service", "cleaners", "house cleaning", "commercial cleaning"],
  contractor: [
    "general contractor",
    "home renovation",
    "handyman",
    "electrical contractor",
    "plumbing contractor",
  ],
  fitness: ["personal trainer", "gym", "fitness studio", "yoga studio", "crossfit"],
  salon: ["hair salon", "barbershop", "nail salon", "beauty salon"],
  bakery: ["bakery", "cake shop", "pastry shop"],
  retail: ["boutique", "retail store", "shop", "fashion store"],
  hospitality: ["hotel", "restaurant", "cafe", "event venue"],
  professional_services: [
    "accounting firm",
    "law firm",
    "consulting firm",
    "real estate agency",
  ],
  other: [],
};

function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchGooglePlaces(
  query: string,
  location: string,
  apiKey: string,
): Promise<GooglePlaceResult[]> {
  const url = "https://places.googleapis.com/v1/places:searchText";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.id,places.rating,places.userRatingCount,places.types",
    },
    body: JSON.stringify({
      textQuery: `${query} in ${location}`,
      languageCode: "en",
      regionCode: "NG",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google Places API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const places = data.places || [];

  return places.map((p: any) => ({
    place_id: p.id,
    name: p.displayName?.text || "",
    formatted_address: p.formattedAddress || "",
    formatted_phone_number: p.nationalPhoneNumber || undefined,
    website: p.websiteUri || undefined,
    types: p.types || [],
    rating: p.rating || undefined,
    user_ratings_total: p.userRatingCount || undefined,
  }));
}

export async function runIngestion(): Promise<IngestSummary[]> {
  const supabase = createAdminClient();
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    throw new Error("GOOGLE_PLACES_API_KEY not configured");
  }

  const summaries: IngestSummary[] = [];

  const { data: searches } = await supabase
    .from("zoftware_saved_searches")
    .select("*")
    .eq("is_active", true);

  if (!searches || searches.length === 0) {
    console.log("No active saved searches found");
    return summaries;
  }

  for (const search of searches as SavedSearch[]) {
    const startedAt = new Date().toISOString();
    let fetched = 0;
    let inserted = 0;
    let duplicates = 0;
    let failed = 0;
    let linkedinFound = 0;
    let emailsFound = 0;
    let error: string | null = null;

    try {
      const searchTerms =
        search.keywords && search.keywords.length > 0
          ? search.keywords
          : search.industry
            ? INDUSTRY_SEARCH_TERMS[search.industry] || [search.industry]
            : ["company"];

      const location = search.city || "Lagos, Nigeria";

      for (const term of searchTerms) {
        const places = await searchGooglePlaces(term, location, apiKey);
        fetched += places.length;

        // Enrich a small group concurrently so website lookups don't make ingestion
        // spend the full serverless execution window on one company at a time.
        for (let i = 0; i < places.length; i += 5) {
          const batch = places.slice(i, i + 5);
          const results = await Promise.all(
            batch.map((place) => upsertCompany(supabase, place, search.industry)),
          );
          for (const result of results) {
            if (result.status === "inserted") inserted++;
            if (result.status === "duplicate") duplicates++;
            if (result.status === "failed") failed++;
            if (result.linkedin) linkedinFound++;
            if (result.email) emailsFound++;
          }
        }

        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }

    await supabase.from("zoftware_ingestion_runs").insert({
      source: "google_places",
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      fetched_count: fetched,
      inserted_count: inserted,
      duplicate_count: duplicates,
      error,
    });

    summaries.push({
      source: "google_places",
      fetched,
      inserted,
      duplicates,
      failed,
      linkedin_found: linkedinFound,
      emails_found: emailsFound,
      error,
    });
  }

  return summaries;
}

export async function enrichMissingLinkedIn(limit = 40): Promise<{
  checked: number;
  updated: number;
  skipped: number;
}> {
  const supabase = createAdminClient();

  const { data: rows } = await supabase
    .from("zoftware_companies")
    .select("id, website, linkedin_url")
    .not("website", "is", null)
    .is("linkedin_url", null)
    .order("created_at", { ascending: false })
    .limit(limit);

  let checked = 0;
  let updated = 0;
  let skipped = 0;

  for (const row of rows || []) {
    checked++;
    if (!row.website) {
      skipped++;
      continue;
    }
    const linkedin = await findLinkedInOnWebsite(row.website);
    if (!linkedin) {
      skipped++;
      await new Promise((r) => setTimeout(r, 200));
      continue;
    }
    const { error } = await supabase
      .from("zoftware_companies")
      .update({ linkedin_url: linkedin })
      .eq("id", row.id)
      .is("linkedin_url", null);
    if (!error) updated++;
    else skipped++;
    await new Promise((r) => setTimeout(r, 250));
  }

  return { checked, updated, skipped };
}

export async function enrichMissingEmails(limit = 20): Promise<{
  checked: number;
  updated: number;
  skipped: number;
}> {
  const supabase = createAdminClient();
  const { data: rows, error } = await supabase
    .from("zoftware_contacts")
    .select("id, email, notes, zoftware_companies(website)")
    .is("email", null)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);

  let checked = 0;
  let updated = 0;
  let skipped = 0;
  const candidates = (rows || []).filter((row: any) => {
    const company = Array.isArray(row.zoftware_companies)
      ? row.zoftware_companies[0]
      : row.zoftware_companies;
    return !!company?.website;
  });

  for (let i = 0; i < candidates.length; i += 4) {
    const batch = candidates.slice(i, i + 4);
    const results = await Promise.all(batch.map(async (row: any) => {
      const company = Array.isArray(row.zoftware_companies)
        ? row.zoftware_companies[0]
        : row.zoftware_companies;
      const found = await findPublicEmail(company.website);
      return { row, found };
    }));

    for (const { row, found } of results) {
      checked++;
      if (!found) {
        skipped++;
        continue;
      }
      const note = [row.notes, `Public email found on: ${found.sourceUrl}`]
        .filter(Boolean)
        .join("\\n");
      const { error: updateError } = await supabase
        .from("zoftware_contacts")
        .update({ email: found.email, notes: note })
        .eq("id", row.id)
        .is("email", null);
      if (updateError) skipped++;
      else updated++;
    }
  }

  return { checked, updated, skipped: skipped + (rows?.length || 0) - candidates.length };
}

async function upsertCompany(
  supabase: ReturnType<typeof createAdminClient>,
  place: GooglePlaceResult,
  industry: Industry | null,
): Promise<{ status: "inserted" | "duplicate" | "failed"; linkedin: boolean; email: boolean }> {
  const normalizedName = normalizeCompanyName(place.name);

  const { data: existing } = await supabase
    .from("zoftware_companies")
    .select("id, disapproved_at")
    .eq("normalized_name", normalizedName)
    .maybeSingle();

  if (existing) {
    return { status: "duplicate", linkedin: false, email: false };
  }

  let linkedinUrl: string | null = null;
  if (place.website) {
    linkedinUrl = await findLinkedInOnWebsite(place.website);
  }

  const phone = (place.formatted_phone_number || "").trim() || null;
  const website = (place.website || "").trim() || null;
  let publicEmail: { email: string; sourceUrl: string } | null = null;
  if (website) {
    try {
      publicEmail = await findPublicEmail(website);
    } catch {
      // Email discovery is best-effort; never block a lead because a website is unavailable.
    }
  }
  const unreachable = !phone && !website;

  const row: Record<string, unknown> = {
    name: place.name,
    normalized_name: normalizedName,
    industry,
    city: "Lagos",
    state: "Lagos",
    phone,
    website,
    google_place_id: place.place_id,
    size: null,
    linkedin_url: linkedinUrl,
    notes: unreachable ? "Auto-disapproved: no phone or website" : null,
    disapproved_at: unreachable ? new Date().toISOString() : null,
  };

  const { data: created, error: insertError } = await supabase
    .from("zoftware_companies")
    .insert(row)
    .select("id")
    .single();

  if (insertError || !created?.id) {
    console.error(`Failed to insert company ${place.name}:`, insertError?.message);
    return { status: "failed", linkedin: false, email: false };
  }

  if (unreachable) {
    return { status: "duplicate", linkedin: false, email: false };
  }

  // Primary contact so list/detail can show phone & email
  const { data: contact, error: contactError } = await supabase
    .from("zoftware_contacts")
    .insert({
      company_id: created.id,
      name: place.name,
      role: "Owner / Manager",
      phone,
      email: publicEmail?.email ?? null,
      notes: publicEmail ? `Public email found on: ${publicEmail.sourceUrl}` : null,
      is_decision_maker: true,
    })
    .select("id")
    .single();

  if (contactError) {
    console.error(`Contact insert failed for ${place.name}:`, contactError.message);
  }

  const { error: leadError } = await supabase.from("zoftware_leads").insert({
    company_id: created.id,
    contact_id: contact?.id ?? null,
    stage: "prospect",
    source: "google_places",
  });

  if (leadError) {
    console.error(`Company inserted but lead failed for ${place.name}:`, leadError.message);
    return { status: "failed", linkedin: !!linkedinUrl, email: !!publicEmail };
  }

  return { status: "inserted", linkedin: !!linkedinUrl, email: !!publicEmail };
}
