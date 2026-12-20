import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { count: totalLeads } = await supabase
    .from("zoftware_leads")
    .select("*", { count: "exact", head: true });

  const { count: contactedLeads } = await supabase
    .from("zoftware_leads")
    .select("*", { count: "exact", head: true })
    .eq("stage", "contacted");

  const { count: repliedLeads } = await supabase
    .from("zoftware_leads")
    .select("*", { count: "exact", head: true })
    .eq("stage", "replied");

  const { count: meetingLeads } = await supabase
    .from("zoftware_leads")
    .select("*", { count: "exact", head: true })
    .eq("stage", "meeting");

  const replyRate =
    totalLeads && contactedLeads
      ? Math.round((repliedLeads! / contactedLeads!) * 100)
      : 0;
  const meetingRate = repliedLeads
    ? Math.round((meetingLeads! / repliedLeads!) * 100)
    : 0;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const { count: messagesToday } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .in("type", ["whatsapp_sent", "email", "call"])
    .gte("sent_at", startOfToday.toISOString());

  const startOfWeek = new Date();
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const { count: messagesThisWeek } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .in("type", ["whatsapp_sent", "email", "call"])
    .gte("sent_at", startOfWeek.toISOString());

  const { count: totalMessagesSent } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .in("type", ["whatsapp_sent", "email", "call"]);

  const { count: repliesToday } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .in("type", ["whatsapp_reply", "email_reply"])
    .gte("replied_at", startOfToday.toISOString());

  const { count: followUpsToday } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .eq("notes", "follow_up_confirmed")
    .gte("sent_at", startOfToday.toISOString());

  const { count: followUpsThisWeek } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .eq("notes", "follow_up_confirmed")
    .gte("sent_at", startOfWeek.toISOString());

  const { count: followUpsTotal } = await supabase
    .from("zoftware_interactions")
    .select("*", { count: "exact", head: true })
    .eq("notes", "follow_up_confirmed");

  const today = new Date().toISOString().split("T")[0];
  const { data: followUps } = await supabase
    .from("zoftware_leads")
    .select("*, zoftware_companies(name)")
    .lte("next_follow_up_at", today)
    .order("next_follow_up_at", { ascending: true })
    .limit(10);

  const card =
    "rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-5 flex flex-col justify-between min-h-[100px]";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1 text-sm sm:text-base">
          Outreach overview for Zoftware Development
        </p>
      </div>

      {/* Pipeline — 4 equal */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Pipeline
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Total leads</div>
          <div className="text-2xl sm:text-3xl font-bold text-white">{totalLeads || 0}</div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Contacted</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#3ecef7]">
            {contactedLeads || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Reply rate</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#7deb7d]">{replyRate}%</div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Meeting rate</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#aeeaf7]">{meetingRate}%</div>
        </div>
      </div>

      {/* Activity — 4 equal */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Activity
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Messages today</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#3ecef7]">
            {messagesToday || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Messages this week</div>
          <div className="text-2xl sm:text-3xl font-bold text-white">
            {messagesThisWeek || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Total messages</div>
          <div className="text-2xl sm:text-3xl font-bold text-white">
            {totalMessagesSent || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Replies today</div>
          <div className="text-2xl sm:text-3xl font-bold text-[#7deb7d]">
            {repliesToday || 0}
          </div>
        </div>
      </div>

      {/* Follow-ups — 3 equal full width */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Follow-ups sent
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-10">
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">Today</div>
          <div className="text-2xl sm:text-3xl font-bold text-amber-400">
            {followUpsToday || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">This week</div>
          <div className="text-2xl sm:text-3xl font-bold text-orange-400">
            {followUpsThisWeek || 0}
          </div>
        </div>
        <div className={card}>
          <div className="text-xs sm:text-sm text-slate-400 mb-1">All time</div>
          <div className="text-2xl sm:text-3xl font-bold text-white">
            {followUpsTotal || 0}
          </div>
        </div>
      </div>

      {/* Quick actions — 5 links, balanced */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        Quick actions
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-10">
        {[
          {
            href: "/leads",
            title: "Leads",
            desc: "Pipeline",
          },
          {
            href: "/follow-ups",
            title: "Follow-ups",
            desc: "Due outreach",
          },
          {
            href: "/activity",
            title: "Calendar",
            desc: "Daily sends",
          },
          {
            href: "/companies-to-approve",
            title: "Triage",
            desc: "Approve companies",
          },
          {
            href: "/settings",
            title: "Settings",
            desc: "Searches & ingest",
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-4 hover:border-[#3ecef7]/40 hover:bg-[#1a1a28] transition-colors"
          >
            <h3 className="font-semibold text-white text-sm">{item.title}</h3>
            <p className="text-xs text-slate-400 mt-1">{item.desc}</p>
          </Link>
        ))}
      </div>

      {followUps && followUps.length > 0 && (
        <div className="rounded-xl border border-[rgba(62,206,247,0.12)] bg-[#161622] p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Follow-ups due</h2>
          <div className="space-y-2">
            {followUps.map((lead: any) => (
              <div
                key={lead.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white/5"
              >
                <div className="min-w-0">
                  <div className="font-medium text-white truncate">
                    {lead.zoftware_companies?.name}
                  </div>
                  <div className="text-xs text-slate-400">Stage: {lead.stage}</div>
                </div>
                <Link
                  href={`/leads/${lead.id}`}
                  className="shrink-0 text-[#3ecef7] text-sm font-medium"
                >
                  View →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
