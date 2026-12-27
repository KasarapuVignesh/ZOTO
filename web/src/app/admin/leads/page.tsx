"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { formatDate, formatLakh, SERVICE_SHORT, STAGES } from "@/lib/format";
import type { Lead } from "@/lib/types";

export default function LeadsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Leads />
    </Suspense>
  );
}

function Leads() {
  const params = useSearchParams();
  const router = useRouter();
  const stage = params.get("stage") ?? "";
  const followUpDue = params.get("follow_up_due") === "true";
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Lead[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    const qs = new URLSearchParams({ limit: "200" });
    if (stage) qs.set("stage", stage);
    if (followUpDue) qs.set("follow_up_due", "true");
    if (q.trim()) qs.set("q", q.trim());
    api<{ items: Lead[]; total: number }>(`/leads?${qs}`)
      .then((r) => { setItems(r.items); setTotal(r.total); setError(null); })
      .catch((e) => setError(e.message));
  }, [stage, followUpDue, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const setStage = (s: string) => router.replace(s ? `/admin/leads?stage=${s}` : "/admin/leads");

  return (
    <>
      <PageTitle title="Leads" sub="Every enquiry and outreach contact, from first message to signed deal.">
        <Button onClick={() => setAdding((a) => !a)}>{adding ? "Close" : "+ Add lead"}</Button>
      </PageTitle>

      {adding && <AddLead onCreated={(id) => router.push(`/admin/leads/${id}`)} />}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FilterChip active={!stage && !followUpDue} onClick={() => setStage("")}>All</FilterChip>
        {STAGES.map((s) => (
          <FilterChip key={s.value} active={stage === s.value} onClick={() => setStage(s.value)}>{s.label}</FilterChip>
        ))}
        {followUpDue && <FilterChip active onClick={() => setStage("")}>Follow-ups due ✕</FilterChip>}
        <input className="input ml-auto w-full sm:w-64" placeholder="Search name, company, email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <ErrorBox error={error} />
      {!items ? !error && <Loading /> : items.length === 0 ? (
        <Empty>No leads here yet. Leads from the website and app appear automatically; add outreach contacts with “Add lead”.</Empty>
      ) : (
        <>
          <Table head={["Lead", "Service", "Stage", "Value", "Follow-up", "Source", "Received"]}>
            {items.map((l) => {
              const due = l.follow_up_date && l.follow_up_date <= new Date().toISOString().slice(0, 10) && !["won", "lost"].includes(l.stage);
              return (
                <tr key={l.id} className="cursor-pointer hover:bg-canvas" onClick={() => router.push(`/admin/leads/${l.id}`)}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/leads/${l.id}`} className="font-medium text-ink hover:text-brand-600">{l.name}</Link>
                    <p className="text-xs text-muted">{l.company ?? l.email}{l.country ? ` · ${l.country}` : ""}</p>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{SERVICE_SHORT[l.service] ?? l.service}</td>
                  <td className="px-4 py-3"><Badge value={l.stage} /></td>
                  <td className="px-4 py-3">{formatLakh(l.estimated_value_inr)}</td>
                  <td className={`px-4 py-3 ${due ? "font-medium text-danger" : "text-ink-soft"}`}>{l.follow_up_date ? formatDate(l.follow_up_date) : "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">{l.source.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-ink-soft">{formatDate(l.created_at)}</td>
                </tr>
              );
            })}
          </Table>
          <p className="mt-2 text-xs text-muted">{total} lead{total === 1 ? "" : "s"}</p>
        </>
      )}
    </>
  );
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${active ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line hover:ring-ink"}`}
    >
      {children}
    </button>
  );
}

function AddLead({ onCreated }: { onCreated: (id: number) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    try {
      const lead = await api<Lead>("/leads", {
        method: "POST",
        body: {
          name: f.name,
          company: f.company || null,
          email: f.email,
          country: f.country || null,
          service: f.service,
          source: f.source,
          stage: f.stage,
          project_description: f.notes ?? "",
          estimated_value_inr: f.value ? Number(f.value) : null,
          follow_up_date: f.follow_up_date || null,
        },
      });
      onCreated(lead.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setBusy(false);
    }
  }

  return (
    <Card title="Add a lead" className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Name *"><input name="name" required className="input" /></Field>
        <Field label="Company"><input name="company" className="input" /></Field>
        <Field label="Email *"><input name="email" type="email" required className="input" /></Field>
        <Field label="Country"><input name="country" className="input" /></Field>
        <Field label="Service">
          <select name="service" className="input" defaultValue="dedicated_team">
            {Object.entries(SERVICE_SHORT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Source">
          <select name="source" className="input" defaultValue="linkedin">
            {["linkedin", "outbound", "referral", "partner_agency", "marketplace", "other"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
        </Field>
        <Field label="Stage">
          <select name="stage" className="input" defaultValue="contacted">
            {STAGES.filter((s) => !["won", "lost"].includes(s.value)).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Estimated value (₹)"><input name="value" type="number" min={0} className="input" /></Field>
        <Field label="Follow up on"><input name="follow_up_date" type="date" className="input" /></Field>
        <div className="sm:col-span-2 lg:col-span-3"><Field label="Notes"><input name="notes" className="input" placeholder="Context, what they need, who referred them…" /></Field></div>
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save lead"}</Button>
          <ErrorBox error={error} />
        </div>
      </form>
    </Card>
  );
}
