import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import { ApproveButton } from "./ApproveButton";
import { EnrichLinkedInButton } from "./EnrichLinkedInButton";

export const dynamic = "force-dynamic";

export default async function CompaniesToApprovePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: allCompanies } = await supabase
    .from("zoftware_companies")
    .select("*, zoftware_leads(id)")
    .order("created_at", { ascending: false });

  const unapprovedCompanies =
    allCompanies?.filter(
      (c: any) =>
        (!c.zoftware_leads || c.zoftware_leads.length === 0) && !c.disapproved_at
    ) || [];

  // Prefer companies that already have LinkedIn (ready for social outreach)
  const withLinkedIn = unapprovedCompanies.filter((c: any) => c.linkedin_url);
  const withoutLinkedIn = unapprovedCompanies.filter((c: any) => !c.linkedin_url);
  const sorted = [...withLinkedIn, ...withoutLinkedIn];

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Companies to Approve</h1>
          <p className="text-gray-600 mt-1">
            Approve companies as leads — LinkedIn-ready ones listed first
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {withLinkedIn.length} with LinkedIn · {withoutLinkedIn.length} without
          </p>
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          <EnrichLinkedInButton />
          <Link
            href="/leads"
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← View All Leads
          </Link>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 mb-4">All companies are already approved</p>
          <Link
            href="/leads"
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            View All Leads →
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold">
              {sorted.length} compan{sorted.length === 1 ? "y" : "ies"} to approve
            </h2>
          </div>
          <div className="divide-y">
            {sorted.map((company: any) => (
              <div key={company.id} className="p-6 hover:bg-gray-50">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {company.name}
                      </h3>
                      {company.linkedin_url ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-medium">
                          LinkedIn ready
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                          No LinkedIn yet
                        </span>
                      )}
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-gray-600">
                      <div>Industry: {company.industry || "Not specified"}</div>
                      <div>
                        Location: {company.city}, {company.state}
                      </div>
                      {company.linkedin_url && (
                        <div>
                          LinkedIn:{" "}
                          <a
                            href={company.linkedin_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {company.linkedin_url}
                          </a>
                        </div>
                      )}
                      {company.website && (
                        <div>
                          Website:{" "}
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {company.website}
                          </a>
                        </div>
                      )}
                      {company.phone && <div>Phone: {company.phone}</div>}
                    </div>
                  </div>
                  <ApproveButton companyId={company.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
