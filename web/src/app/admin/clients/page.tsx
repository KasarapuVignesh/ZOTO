"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { CURRENCIES, ENGAGEMENT_TYPES, formatDate, formatLakh, RECURRING_TYPES, todayISO } from "@/lib/format";
import type { Client, Engagement } from "@/lib/types";

const TYPE_LABEL = Object.fromEntries(ENGAGEMENT_TYPES.map((t) => [t.value, t.label]));
const STATUSES = ["proposed", "active", "paused", "completed", "cancelled"];

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[] | null>(null);
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<"client" | "engagement" | null>(null);

  const load = useCallback(() => {
    Promise.all([api<Client[]>("/clients"), api<Engagement[]>("/engagements")])
      .then(([c, e]) => { setClients(c); setEngagements(e); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function setStatus(e: Engagement, status: string) {
    try {
      await api(`/engagements/${e.id}`, { method: "PATCH", body: { status } });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  const mrr = engagements.filter((e) => e.status === "active" && RECURRING_TYPES.includes(e.type)).reduce((s, e) => s + (e.monthly_value_inr ?? 0), 0);

  return (
    <>
      <PageTitle title="Clients & engagements" sub={`Active monthly recurring revenue: ${formatLakh(mrr)}`}>
        <Button variant="secondary" onClick={() => setPanel(panel === "client" ? null : "client")}>+ Client</Button>
        <Button onClick={() => setPanel(panel === "engagement" ? null : "engagement")} disabled={!clients?.length}>+ Engagement</Button>
      </PageTitle>
      <ErrorBox error={error} />

      {panel === "client" && <ClientForm onSaved={() => { setPanel(null); load(); }} />}
      {panel === "engagement" && clients && <EngagementForm clients={clients} onSaved={() => { setPanel(null); load(); }} />}

      {!clients ? !error && <Loading /> : (
        <div className="space-y-8">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Engagements</h2>
            {engagements.length === 0 ? (
              <Empty>No engagements yet. Convert a won lead, or add one with “+ Engagement”.</Empty>
            ) : (
              <Table head={["Engagement", "Client", "Type", "Value", "Margin", "Start", "Status"]}>
                {engagements.map((e) => {
                  const recurring = RECURRING_TYPES.includes(e.type);
                  const margin = recurring && e.monthly_value_inr && e.monthly_cost_inr != null
                    ? Math.round(((e.monthly_value_inr - e.monthly_cost_inr) / e.monthly_value_inr) * 100)
                    : null;
                  return (
                    <tr key={e.id}>
                      <td className="px-4 py-3 font-medium text-ink">{e.title}</td>
                      <td className="px-4 py-3 text-ink-soft">{e.client_name}</td>
                      <td className="px-4 py-3 text-ink-soft">{TYPE_LABEL[e.type] ?? e.type}</td>
                      <td className="px-4 py-3">{recurring ? `${formatLakh(e.monthly_value_inr)}/mo` : formatLakh(e.contract_value_inr)}</td>
                      <td className={`px-4 py-3 ${margin != null && margin < 30 ? "font-medium text-danger" : "text-ink-soft"}`}>{margin != null ? `${margin}%` : "—"}</td>
                      <td className="px-4 py-3 text-ink-soft">{formatDate(e.start_date)}</td>
                      <td className="px-4 py-3">
                        <select className="rounded-md border border-line bg-white px-2 py-1 text-xs" value={e.status} onChange={(ev) => setStatus(e, ev.target.value)} aria-label="Status">
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-sm font-semibold text-ink">Clients</h2>
            {clients.length === 0 ? <Empty>No clients yet.</Empty> : (
              <Table head={["Client", "Contact", "Country", "Currency", "Engagements", "Since"]}>
                {clients.map((c) => {
                  const mine = engagements.filter((e) => e.client_id === c.id);
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-medium text-ink">{c.name}</td>
                      <td className="px-4 py-3 text-ink-soft">{c.contact_name ?? "—"}{c.email && <span className="block text-xs text-muted">{c.email}</span>}</td>
                      <td className="px-4 py-3 text-ink-soft">{c.country ?? "—"}</td>
                      <td className="px-4 py-3 text-ink-soft">{c.billing_currency}</td>
                      <td className="px-4 py-3">{mine.length ? mine.map((e) => <Badge key={e.id} value={e.status} label={e.title} />) : "—"}</td>
                      <td className="px-4 py-3 text-ink-soft">{formatDate(c.created_at)}</td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function ClientForm({ onSaved }: { onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      await api("/clients", {
        method: "POST",
        body: { name: f.name, contact_name: f.contact_name || null, email: f.email || null, country: f.country || null, billing_currency: f.currency },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }
  return (
    <Card title="New client" className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Company / client name *"><input name="name" required className="input" /></Field>
        <Field label="Contact person"><input name="contact_name" className="input" /></Field>
        <Field label="Email"><input name="email" type="email" className="input" /></Field>
        <Field label="Country"><input name="country" className="input" /></Field>
        <Field label="Billing currency"><select name="currency" className="input">{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-5"><Button type="submit">Save client</Button><ErrorBox error={error} /></div>
      </form>
    </Card>
  );
}

function EngagementForm({ clients, onSaved }: { clients: Client[]; onSaved: () => void }) {
  const [type, setType] = useState("fixed_price");
  const [error, setError] = useState<string | null>(null);
  const recurring = RECURRING_TYPES.includes(type);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const num = (k: string) => (f[k] ? Number(f[k]) : null);
    try {
      await api("/engagements", {
        method: "POST",
        body: {
          client_id: Number(f.client_id),
          title: f.title,
          type,
          status: f.status,
          contract_value_inr: recurring ? null : num("amount"),
          monthly_value_inr: recurring ? num("amount") : null,
          monthly_cost_inr: recurring ? num("cost") : null,
          start_date: f.start_date || null,
        },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  return (
    <Card title="New engagement" className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Client *"><select name="client_id" className="input" required>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Title *"><input name="title" required className="input" /></Field>
        <Field label="Type"><select className="input" value={type} onChange={(e) => setType(e.target.value)}>{ENGAGEMENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></Field>
        <Field label="Status"><select name="status" className="input" defaultValue="active">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label={recurring ? "Monthly fee (₹)" : "Contract value (₹)"}><input name="amount" type="number" min={0} className="input" /></Field>
        {recurring && (
          <Field label="Monthly delivery cost (₹)" hint="Developer pay + overheads, for margin tracking">
            <input name="cost" type="number" min={0} className="input" />
          </Field>
        )}
        <Field label="Start date"><input name="start_date" type="date" className="input" defaultValue={todayISO()} /></Field>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4"><Button type="submit">Save engagement</Button><ErrorBox error={error} /></div>
      </form>
    </Card>
  );
}
