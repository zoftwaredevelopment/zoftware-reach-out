import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StageSelect } from "./StageSelect";
import { LeadRowActions } from "./LeadRowActions";

export const dynamic = "force-dynamic";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; stage?: string; industry?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const search = (params.search || "").toLowerCase();
  const stageFilter = params.stage || "";
  const industryFilter = params.industry || "";

  const { data: allLeads } = await supabase
    .from("zoftware_leads")
    .select(
      "*, zoftware_companies(name, industry, city, website, phone, email), zoftware_contacts(name, role, phone, email)"
    )
    .neq("stage", "disqualified")
    .order("updated_at", { ascending: false });

  const leads = (allLeads || []).filter((lead: any) => {
    if (stageFilter && lead.stage !== stageFilter) return false;
    if (
      industryFilter &&
      lead.zoftware_companies?.industry?.toLowerCase() !==
        industryFilter.toLowerCase()
    )
      return false;
    if (search) {
      const company = (lead.zoftware_companies?.name || "").toLowerCase();
      const contact = (lead.zoftware_contacts?.name || "").toLowerCase();
      const industry = (lead.zoftware_companies?.industry || "").toLowerCase();
      const city = (lead.zoftware_companies?.city || "").toLowerCase();
      if (
        !company.includes(search) &&
        !contact.includes(search) &&
        !industry.includes(search) &&
        !city.includes(search)
      )
        return false;
    }
    return true;
  });

  const now = new Date();
  const freshLeads = leads.filter((l: any) => {
    if (!l.next_follow_up_at) return true;
    return new Date(l.next_follow_up_at) > now;
  });

  const allIndustries = [
    ...new Set(
      (allLeads || [])
        .map((l: any) => l.zoftware_companies?.industry)
        .filter(Boolean)
    ),
  ].sort();

  const allStages = [...new Set((allLeads || []).map((l: any) => l.stage))].sort();

  function formatDate(iso: string | null) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    } catch {
      return "—";
    }
  }

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Leads</h1>
          <p className="text-gray-600 mt-1">
            {freshLeads.length} lead{freshLeads.length === 1 ? "" : "s"} in pipeline
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            href="/follow-ups"
            className="px-4 py-2 bg-amber-100 text-amber-900 rounded hover:bg-amber-200 text-sm font-medium border border-amber-200"
          >
            Follow-ups
          </Link>
          <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium">
            ← Dashboard
          </Link>
        </div>
      </div>

      <form className="mb-6 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs text-gray-500 mb-1">Search</label>
          <input
            name="search"
            defaultValue={params.search || ""}
            placeholder="Company, contact, city…"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Stage</label>
          <select
            name="stage"
            defaultValue={stageFilter}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">All</option>
            {allStages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Industry</label>
          <select
            name="industry"
            defaultValue={industryFilter}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="">All</option>
            {allIndustries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
        >
          Filter
        </button>
        <Link href="/leads" className="text-sm text-gray-500 hover:text-gray-800 px-2 py-2">
          Clear
        </Link>
      </form>

      {freshLeads.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 mb-4">No leads match these filters</p>
          <Link href="/companies-to-approve" className="text-blue-600 hover:text-blue-800 font-medium">
            Review triage →
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Industry
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Website
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last contact
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {freshLeads.map((lead: any) => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {lead.zoftware_companies?.name || "—"}
                      </Link>
                      <div className="text-sm text-gray-500">
                        {lead.zoftware_companies?.city}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {lead.zoftware_contacts?.name || "—"}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lead.zoftware_contacts?.role || "—"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {lead.zoftware_companies?.industry || "—"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {lead.zoftware_companies?.website ? (
                        <a
                          href={
                            lead.zoftware_companies.website.startsWith("http")
                              ? lead.zoftware_companies.website
                              : `https://${lead.zoftware_companies.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {String(lead.zoftware_companies.website).replace(/^https?:\/\//i, "")}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StageSelect leadId={lead.id} currentStage={lead.stage} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(lead.last_contacted_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <LeadRowActions
                        leadId={lead.id}
                        phone={
                          lead.zoftware_contacts?.phone ||
                          lead.zoftware_companies?.phone
                        }
                        email={
                          lead.zoftware_contacts?.email ||
                          lead.zoftware_companies?.email
                        }
                        companyName={lead.zoftware_companies?.name}
                        contactName={lead.zoftware_contacts?.name}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
