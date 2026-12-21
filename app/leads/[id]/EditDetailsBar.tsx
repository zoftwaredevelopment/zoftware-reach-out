"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function EditDetailsBar({
  lead,
  company,
  contact,
  onUpdated,
}: {
  lead: any;
  company: any;
  contact: any;
  onUpdated: (next: {
    lead: any;
    company: any;
    contact: any;
  }) => void;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [form, setForm] = useState({
    company_phone: "",
    company_website: "",
    company_notes: "",
    company_city: "",
    contact_name: "",
    contact_role: "",
    contact_phone: "",
    contact_email: "",
    contact_linkedin: "",
    lead_notes: "",
  });

  const update = (key: string, value: string) =>
    setForm((p) => ({ ...p, [key]: value }));

  const start = () => {
    const co = company || {};
    const ct = contact || {};
    setForm({
      company_phone: co.phone || ct.phone || "",
      company_website: co.website || "",
      company_notes: co.notes || "",
      company_city: co.city || "",
      contact_name: ct.name || "",
      contact_role: ct.role || "",
      contact_phone: ct.phone || co.phone || "",
      contact_email: ct.email || "",
      contact_linkedin: ct.linkedin_url || co.linkedin_url || "",
      lead_notes: lead?.notes || "",
    });
    setEditing(true);
    setMsg(null);
    setErr(null);
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      let nextCompany = { ...(company || {}) };
      let nextContact = contact ? { ...contact } : null;
      let nextLead = { ...lead };

      const phone = form.contact_phone.trim() || form.company_phone.trim() || null;

      if (company?.id) {
        const { error } = await supabase
          .from("zoftware_companies")
          .update({
            phone,
            website: form.company_website.trim() || null,
            notes: form.company_notes.trim() || null,
            city: form.company_city.trim() || null,
          })
          .eq("id", company.id);
        if (error) throw new Error(error.message);
        nextCompany = {
          ...nextCompany,
          phone,
          website: form.company_website.trim() || null,
          notes: form.company_notes.trim() || null,
          city: form.company_city.trim() || null,
        };
      }

      if (contact?.id) {
        const { error } = await supabase
          .from("zoftware_contacts")
          .update({
            name: form.contact_name.trim() || null,
            role: form.contact_role.trim() || null,
            phone,
            email: form.contact_email.trim() || null,
            linkedin_url: form.contact_linkedin.trim() || null,
          })
          .eq("id", contact.id);
        if (error) throw new Error(error.message);
        nextContact = {
          ...nextContact,
          name: form.contact_name.trim() || null,
          role: form.contact_role.trim() || null,
          phone,
          email: form.contact_email.trim() || null,
          linkedin_url: form.contact_linkedin.trim() || null,
        };
      } else if (
        form.contact_name ||
        form.contact_phone ||
        form.contact_email ||
        form.contact_linkedin
      ) {
        const payload: any = {
          name: form.contact_name.trim() || null,
          role: form.contact_role.trim() || null,
          phone,
          email: form.contact_email.trim() || null,
          linkedin_url: form.contact_linkedin.trim() || null,
          is_decision_maker: true,
        };
        if (company?.id) payload.company_id = company.id;
        const { data: created, error } = await supabase
          .from("zoftware_contacts")
          .insert(payload)
          .select()
          .single();
        if (error) throw new Error(error.message);
        nextContact = created;
        if (created?.id) {
          await supabase
            .from("zoftware_leads")
            .update({ contact_id: created.id })
            .eq("id", lead.id);
          nextLead = { ...nextLead, contact_id: created.id };
        }
      }

      const { error: lErr } = await supabase
        .from("zoftware_leads")
        .update({
          notes: form.lead_notes.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", lead.id);
      if (lErr) throw new Error(lErr.message);
      nextLead = { ...nextLead, notes: form.lead_notes.trim() || null };

      onUpdated({
        lead: {
          ...nextLead,
          zoftware_companies: nextCompany,
          zoftware_contacts: nextContact,
        },
        company: nextCompany,
        contact: nextContact,
      });
      setMsg("Saved");
      setEditing(false);
      router.refresh();
    } catch (e: any) {
      setErr(e.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap gap-2">
        {!editing ? (
          <button
            type="button"
            onClick={start}
            className="px-4 py-2 bg-[#0e96bc] text-white rounded hover:bg-[#0d7696] text-sm font-medium"
          >
            Edit details
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setMsg(null);
                setErr(null);
              }}
              disabled={saving}
              className="px-4 py-2 border border-gray-500 text-gray-300 rounded text-sm font-medium"
            >
              Cancel
            </button>
          </>
        )}
      </div>
      {msg && <p className="text-sm text-green-500">{msg}</p>}
      {err && <p className="text-sm text-red-400">{err}</p>}

      {editing && (
        <div className="rounded-xl border border-[rgba(62,206,247,0.15)] bg-[#161622] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <label className="block">
            <span className="text-slate-400 text-xs">Contact name</span>
            <input
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.contact_name}
              onChange={(e) => update("contact_name", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-slate-400 text-xs">Role</span>
            <input
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.contact_role}
              onChange={(e) => update("contact_role", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-slate-400 text-xs">Phone</span>
            <input
              type="tel"
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.contact_phone}
              onChange={(e) => update("contact_phone", e.target.value)}
              placeholder="+234..."
            />
          </label>
          <label className="block">
            <span className="text-slate-400 text-xs">Email</span>
            <input
              type="email"
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.contact_email}
              onChange={(e) => update("contact_email", e.target.value)}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-slate-400 text-xs">Website</span>
            <input
              type="url"
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.company_website}
              onChange={(e) => update("company_website", e.target.value)}
              placeholder="https://"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-slate-400 text-xs">LinkedIn URL</span>
            <input
              type="url"
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.contact_linkedin}
              onChange={(e) => update("contact_linkedin", e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-slate-400 text-xs">City</span>
            <input
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.company_city}
              onChange={(e) => update("company_city", e.target.value)}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-slate-400 text-xs">Company notes</span>
            <textarea
              rows={2}
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.company_notes}
              onChange={(e) => update("company_notes", e.target.value)}
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-slate-400 text-xs">Lead notes</span>
            <textarea
              rows={2}
              className="mt-1 w-full px-2 py-1.5 rounded border border-gray-600 bg-[#0a0a12] text-white"
              value={form.lead_notes}
              onChange={(e) => update("lead_notes", e.target.value)}
            />
          </label>
        </div>
      )}
    </div>
  );
}
