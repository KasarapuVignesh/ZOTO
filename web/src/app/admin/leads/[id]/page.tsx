"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorBox, Field, Loading } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { CURRENCIES, ENGAGEMENT_TYPES, formatDate, formatLakh, RECURRING_TYPES, SERVICE_SHORT, STAGES, todayISO } from "@/lib/format";
import type { Lead } from "@/lib/types";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Lead>(`/leads/${id}`).then(setLead).catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function update(body: Partial<Lead>) {
    setError(null);
    try {
      setLead(await api<Lead>(`/leads/${id}`, { method: "PATCH", body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function remove() {
    if (!confirm("Delete this lead and its history? This cannot be undone.")) return;
    await api(`/leads/${id}`, { method: "DELETE" });
    router.replace("/admin/leads");
  }

  if (!lead) return error ? <ErrorBox error={error} /> : <Loading />;

  return (
    <>
      <Link href="/admin/leads" className="text-sm text-muted hover:text-ink">← Leads</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{lead.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {lead.company ?? "No company"} · <a className="text-brand-600 hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a>
            {lead.phone && <> · <a className="hover:underline" href={`tel:${lead.phone}`}>{lead.phone}</a></>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge value={lead.stage} />
          {lead.client_id && <Link href="/admin/clients" className="text-xs font-medium text-brand-600 hover:underline">Client #{lead.client_id} →</Link>}
        </div>
      </div>
      <ErrorBox error={error} />

      <div className="mt-4 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card title="Pipeline">
            <div className="flex flex-wrap gap-1.5">
              {STAGES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => {
                    if (s.value === "lost") {
                      const reason = prompt("Why was this lead lost? (price, timing, no response, chose competitor…)");
                      if (reason === null) return;
                      update({ stage: "lost", lost_reason: reason || null });
                    } else update({ stage: s.value });
                  }}
                  disabled={s.value === lead.stage}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${s.value === lead.stage ? "bg-ink text-white" : "bg-canvas text-ink-soft hover:bg-brand-50"}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {lead.lost_reason && <p className="mt-3 text-sm text-muted">Lost reason: {lead.lost_reason}</p>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Estimated deal value (₹)" hint="Project value, or 12 × monthly fee for teams">
                <input
                  key={`v${lead.estimated_value_inr}`}
                  type="number"
                  min={0}
                  className="input"
                  defaultValue={lead.estimated_value_inr ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value ? Number(e.target.value) : null;
                    if (v !== lead.estimated_value_inr) update({ estimated_value_inr: v });
                  }}
                />
              </Field>
              <Field label="Next follow-up">
                <input
                  type="date"
                  className="input"
                  value={lead.follow_up_date ?? ""}
                  onChange={(e) => update({ follow_up_date: e.target.value || null })}
                />
              </Field>
            </div>
          </Card>

          <Activities lead={lead} onChange={load} />
        </div>

        <div className="space-y-6">
          <Card title="Enquiry">
            <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
              <Row k="Service" v={SERVICE_SHORT[lead.service] ?? lead.service} />
              {lead.roles_needed.length > 0 && <Row k="Roles" v={lead.roles_needed.join(", ")} />}
              {lead.team_size && <Row k="Team size" v={String(lead.team_size)} />}
              <Row k="Budget" v={lead.budget_range ?? "—"} />
              <Row k="Timeline" v={lead.timeline ?? "—"} />
              <Row k="Country" v={lead.country ?? "—"} />
              <Row k="Consultation" v={lead.wants_consultation ? lead.preferred_meeting_time || "Yes" : "No"} />
              <Row k="Source" v={[lead.source, lead.utm_source, lead.utm_campaign].filter(Boolean).join(" · ")} />
              <Row k="Received" v={formatDate(lead.created_at)} />
            </dl>
            {lead.project_description && (
              <p className="mt-4 whitespace-pre-line rounded-xl bg-canvas p-4 text-sm leading-relaxed text-ink-soft">{lead.project_description}</p>
            )}
          </Card>

          {!lead.client_id && lead.stage !== "lost" && <Convert lead={lead} onDone={setLead} />}

          <Button variant="danger" onClick={remove}>Delete lead</Button>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-muted">{k}</dt>
      <dd className="text-ink">{v}</dd>
    </>
  );
}

function Activities({ lead, onChange }: { lead: Lead; onChange: () => void }) {
  const [kind, setKind] = useState("note");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    try {
      await api(`/leads/${lead.id}/activities`, { method: "POST", body: { kind, body } });
      setBody("");
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  return (
    <Card title="Activity">
      <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
        <select className="input sm:w-32" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Activity type">
          {["note", "call", "email", "meeting", "proposal"].map((k) => <option key={k} value={k}>{k[0].toUpperCase() + k.slice(1)}</option>)}
        </select>
        <input className="input flex-1" placeholder="What happened? What's next?" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button type="submit">Log</Button>
      </form>
      <ErrorBox error={error} />
      <ol className="mt-5 space-y-4 border-l border-line pl-5">
        {(lead.activities ?? []).map((a) => (
          <li key={a.id} className="relative">
            <span className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${a.kind === "stage_change" ? "bg-brand-600" : "bg-line"}`} />
            <p className="text-sm text-ink">{a.body}</p>
            <p className="text-xs text-muted">
              {a.kind.replace("_", " ")} · {new Date(a.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              {a.created_by_name && ` · ${a.created_by_name}`}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Convert({ lead, onDone }: { lead: Lead; onDone: (l: Lead) => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(lead.service === "dedicated_team" ? "dedicated_developer" : lead.service === "maintenance" ? "retainer" : "fixed_price");
  const [error, setError] = useState<string | null>(null);
  const recurring = RECURRING_TYPES.includes(type);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      onDone(await api<Lead>(`/leads/${lead.id}/convert`, {
        method: "POST",
        body: {
          client_name: f.client_name || null,
          billing_currency: f.currency,
          engagement_title: f.title,
          engagement_type: type,
          contract_value_inr: !recurring && f.amount ? Number(f.amount) : null,
          monthly_value_inr: recurring && f.amount ? Number(f.amount) : null,
          start_date: f.start_date || null,
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert");
    }
  }

  if (!open) {
    return (
      <Card>
        <p className="text-sm text-ink">Deal signed?</p>
        <p className="mt-1 text-xs text-muted">Mark as won and create the client and first engagement.</p>
        <Button className="mt-3" onClick={() => setOpen(true)}>Convert to client 🎉</Button>
      </Card>
    );
  }
  return (
    <Card title="Convert to client">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Client name"><input name="client_name" className="input" defaultValue={lead.company ?? lead.name} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Billing currency">
            <select name="currency" className="input" defaultValue={lead.country === "India" || !lead.country ? "INR" : lead.country === "United Kingdom" ? "GBP" : lead.country === "Australia" ? "AUD" : "USD"}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Start date"><input name="start_date" type="date" className="input" defaultValue={todayISO()} /></Field>
        </div>
        <Field label="Engagement type">
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            {ENGAGEMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
        <Field label="Engagement title"><input name="title" required className="input" placeholder={recurring ? "e.g. Dedicated React developer" : "e.g. Customer portal MVP"} /></Field>
        <Field label={recurring ? "Monthly fee (₹)" : "Contract value (₹)"} hint={lead.estimated_value_inr ? `Estimated: ${formatLakh(lead.estimated_value_inr)}` : undefined}>
          <input name="amount" type="number" min={0} className="input" />
        </Field>
        <ErrorBox error={error} />
        <div className="flex gap-2">
          <Button type="submit">Mark won & create client</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </Card>
  );
}
