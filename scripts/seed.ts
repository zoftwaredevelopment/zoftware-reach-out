import { createAdminClient } from "@/lib/supabase/admin";

const SEARCHES = [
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
    keywords: ["general contractor", "home renovation", "handyman", "electrical contractor", "plumbing contractor"],
    is_active: true,
  },
  {
    label: "Fitness studios Lagos",
    industry: "fitness",
    city: "Lagos, Nigeria",
    keywords: ["personal trainer", "gym", "fitness studio", "yoga studio"],
    is_active: true,
  },
  {
    label: "Salons Lagos",
    industry: "salon",
    city: "Lagos, Nigeria",
    keywords: ["hair salon", "barbershop", "nail salon", "beauty salon"],
    is_active: true,
  },
  {
    label: "Bakeries & cafes Lagos",
    industry: "bakery",
    city: "Lagos, Nigeria",
    keywords: ["bakery", "cake shop", "cafe", "pastry"],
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

export async function seed() {
  const supabase = createAdminClient();

  await supabase
    .from("zoftware_saved_searches")
    .update({ is_active: false })
    .ilike("city", "%Ottawa%");

  for (const s of SEARCHES) {
    const { data: existing } = await supabase
      .from("zoftware_saved_searches")
      .select("id")
      .eq("label", s.label)
      .maybeSingle();

    if (existing?.id) {
      await supabase.from("zoftware_saved_searches").update({ ...s }).eq("id", existing.id);
      console.log(`Updated: ${s.label}`);
    } else {
      const { error } = await supabase.from("zoftware_saved_searches").insert(s);
      if (error) console.error(`Error seeding ${s.label}:`, error.message);
      else console.log(`Seeded: ${s.label}`);
    }
  }
  console.log("Nigeria seed complete");
}

seed().catch(console.error);
