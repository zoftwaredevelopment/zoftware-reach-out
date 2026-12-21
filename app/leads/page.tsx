import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { StageSelect } from "./StageSelect";
import { LeadRowActions } from "./LeadRowActions";

export const dynamic = "force-dynamic";

/** PostgREST may return a related row as object or as a 1-element array. */
function firstRel<T>(rel: T | T[] | null | undefined): T | null {
  if (rel == null) return null;
  return Array.isArray(rel) ? rel[0] ?? null : rel;
}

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

  // NOTE: zoftware_companies has no email column — only contacts do.
  const { data: allLeads, error: leadsError } = await supabase
    .from("zoftware_leads")
    .select(
      "*, zoftware_companies(name, industry, city, website, phone), zoftware_contacts(name, role, phone, email)"
    )
    .neq("stage", "disqualified")
    .order("updated_at", { ascending: false });

  if (leadsError) {
    console.error("leads query failed:", leadsError.message);
  }

  const leads = (allLeads || []).filter((lead: any) => {
    const company = firstRel(lead.zoftware_companies);
    const contact = firstRel(lead.zoftware_contacts);

    if (stageFilter && lead.stage !== stageFilter) return false;
    if (
      industryFilter &&
      company?.industry?.toLowerCase() !== industryFilter.toLowerCase()
    )
      return false;
    if (search) {
      const companyName = (company?.name || "").toLowerCase();
      const contactName = (contact?.name || "").toLowerCase();
      const industry = (company?.industry || "").toLowerCase();
      const city = (company?.city || "").toLowerCase();
      if (
        !companyName.includes(search) &&
        !contactName.includes(search) &&
        !industry.includes(search) &&
        !city.includes(search)
      )
        return false;
    }
    return true;
  });

  const visibleLeads = leads;

  const allIndustries = [
    ...new Set(
      (allLeads || [])
        .map((l: any) => firstRel(l.zoftware_companies)?.industry)
        .filter(Boolean)
    ),
  ].sort();

  const allStages = [...new Set((allLeads || []).map((l: any) => l.stage))].sort();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
      <div className="mb-6 sm:mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Leads</h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            {visibleLeads.length} lead{visibleLeads.length === 1 ? "" : "s"} in pipeline
            {leadsError ? (
              <span className="text-red-500"> — query error: {leadsError.message}</span>
            ) : null}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            href="/follow-ups"
            className="px-4 py-2 bg-amber-100 text-amber-900 rounded hover:bg-amber-200 text-sm font-medium border border-amber-200"
          >
            Follow-ups
          </Link>
          <Link href="/" className="text-blue-600 hover:text-blue-800 font-medium text-sm py-2">
            ← Dashboard
          </Link>
        </div>
      </div>

      <form className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-3 items-end">
        <div className="sm:col-span-2 lg:flex-1 lg:min-w-[180px]">
          <label className="block text-xs text-gray-500 mb-1">Search</label>
          <input
            name="search"
            defaultValue={params.search || ""}
            placeholder="Company, contact, city…"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-transparent"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Stage</label>
          <select
            name="stage"
            defaultValue={stageFilter}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-transparent"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-transparent"
          >
            <option value="">All</option>
            {allIndustries.map((ind) => (
              <option key={ind as string} value={ind as string}>
                {ind as string}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 items-center">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
          >
            Filter
          </button>
          <Link href="/leads" className="text-sm text-gray-500 hover:text-gray-800 px-2 py-2">
            Clear
          </Link>
        </div>
      </form>

      {visibleLeads.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 mb-4">No leads match these filters</p>
          <Link href="/settings" className="text-blue-600 hover:text-blue-800 font-medium">
            Settings / re-ingest →
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile: stacked cards — no horizontal scroll */}
          <div className="md:hidden space-y-3">
            {visibleLeads.map((lead: any) => {
              const company = firstRel(lead.zoftware_companies);
              const contact = firstRel(lead.zoftware_contacts);
              const website = company?.website as string | undefined;
              return (
                <div
                  key={lead.id}
                  className="rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/leads/${lead.id}`}
                        className="text-base font-semibold text-[#3ecef7] hover:underline break-words"
                      >
                        {company?.name || "—"}
                      </Link>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {[company?.city, company?.industry].filter(Boolean).join(" · ") ||
                          "—"}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <StageSelect leadId={lead.id} currentStage={lead.stage} />
                    </div>
                  </div>

                  {(contact?.name || contact?.role) && (
                    <p className="text-sm text-slate-300">
                      {contact?.name || "—"}
                      {contact?.role ? (
                        <span className="text-slate-500"> · {contact.role}</span>
                      ) : null}
                    </p>
                  )}

                  {website ? (
                    <a
                      href={website.startsWith("http") ? website : `https://${website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#3ecef7] hover:underline break-all block"
                    >
                      {String(website).replace(/^https?:\/\//i, "")}
                    </a>
                  ) : null}

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
                    <span className="text-xs text-slate-500">
                      Last: {formatDate(lead.last_contacted_at)}
                    </span>
                    <LeadRowActions
                      leadId={lead.id}
                      phone={contact?.phone || company?.phone}
                      email={contact?.email}
                      companyName={company?.name}
                      contactName={contact?.name}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop: full table */}
          <div className="hidden md:block bg-white rounded-lg shadow overflow-hidden">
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
                  {visibleLeads.map((lead: any) => {
                    const company = firstRel(lead.zoftware_companies);
                    const contact = firstRel(lead.zoftware_contacts);
                    return (
                      <tr key={lead.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Link
                            href={`/leads/${lead.id}`}
                            className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            {company?.name || "—"}
                          </Link>
                          <div className="text-sm text-gray-500">{company?.city}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{contact?.name || "—"}</div>
                          <div className="text-sm text-gray-500">{contact?.role || "—"}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {company?.industry || "—"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {company?.website ? (
                            <a
                              href={
                                company.website.startsWith("http")
                                  ? company.website
                                  : `https://${company.website}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline"
                            >
                              {String(company.website).replace(/^https?:\/\//i, "")}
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
                            phone={contact?.phone || company?.phone}
                            email={contact?.email}
                            companyName={company?.name}
                            contactName={contact?.name}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
