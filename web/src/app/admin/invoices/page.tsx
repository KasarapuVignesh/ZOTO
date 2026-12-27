"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { addDaysISO, CURRENCIES, formatDate, formatINR, formatMoney, todayISO } from "@/lib/format";
import type { Client, Engagement, Invoice } from "@/lib/types";

export default function InvoicesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Invoices />
    </Suspense>
  );
}

function Invoices() {
  const params = useSearchParams();
  const [unpaidOnly, setUnpaidOnly] = useState(params.get("unpaid_only") === "true");
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<Invoice | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api<Invoice[]>(`/invoices${unpaidOnly ? "?unpaid_only=true" : ""}`),
      api<Client[]>("/clients"),
      api<Engagement[]>("/engagements"),
    ])
      .then(([i, c, e]) => { setInvoices(i); setClients(c); setEngagements(e); })
      .catch((e) => setError(e.message));
  }, [unpaidOnly]);
  useEffect(load, [load]);

  async function patch(inv: Invoice, body: Partial<Invoice>) {
    try {
      await api(`/invoices/${inv.id}`, { method: "PATCH", body });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  const totals = useMemo(() => {
    const open = (invoices ?? []).filter((i) => i.status === "sent");
    return {
      outstanding: open.reduce((s, i) => s + i.balance * i.fx_rate_to_inr, 0),
      overdue: open.filter((i) => i.is_overdue).reduce((s, i) => s + i.balance * i.fx_rate_to_inr, 0),
    };
  }, [invoices]);

  return (
    <>
      <PageTitle title="Invoices" sub={`Outstanding ${formatINR(totals.outstanding)} · overdue ${formatINR(totals.overdue)}`}>
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" className="accent-brand-600" checked={unpaidOnly} onChange={(e) => setUnpaidOnly(e.target.checked)} /> Unpaid only
        </label>
        <Button onClick={() => setCreating((c) => !c)} disabled={!clients.length} title={!clients.length ? "Add a client first" : undefined}>
          {creating ? "Close" : "+ New invoice"}
        </Button>
      </PageTitle>
      <ErrorBox error={error} />

      {creating && <InvoiceForm clients={clients} engagements={engagements} onSaved={() => { setCreating(false); load(); }} />}
      {paying && <PaymentForm invoice={paying} onDone={() => { setPaying(null); load(); }} onCancel={() => setPaying(null)} />}

      {!invoices ? !error && <Loading /> : invoices.length === 0 ? (
        <Empty>No invoices yet. Raise invoices here to track revenue against the target. Collect advances before starting work.</Empty>
      ) : (
        <Table head={["Invoice", "Client", "Issued", "Due", "Amount", "In ₹", "Balance", "Status", ""]}>
          {invoices.map((i) => (
            <tr key={i.id}>
              <td className="px-4 py-3 font-medium text-ink">{i.number}{i.description && <span className="block text-xs font-normal text-muted">{i.description}</span>}</td>
              <td className="px-4 py-3 text-ink-soft">{i.client_name}</td>
              <td className="px-4 py-3 text-ink-soft">{formatDate(i.issue_date)}</td>
              <td className={`px-4 py-3 ${i.is_overdue ? "font-medium text-danger" : "text-ink-soft"}`}>{formatDate(i.due_date)}</td>
              <td className="px-4 py-3">{formatMoney(i.amount, i.currency)}</td>
              <td className="px-4 py-3 text-ink-soft">{formatINR(i.amount_inr)}</td>
              <td className="px-4 py-3">{i.balance > 0 && i.status !== "void" ? formatMoney(i.balance, i.currency) : "—"}</td>
              <td className="px-4 py-3"><Badge value={i.is_overdue ? "overdue" : i.status} /></td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                {i.status === "draft" && <Button variant="ghost" onClick={() => patch(i, { status: "sent" })}>Mark sent</Button>}
                {i.status === "sent" && <Button variant="ghost" onClick={() => setPaying(i)}>Record payment</Button>}
                {(i.status === "sent" || i.status === "draft") && i.amount_paid === 0 && (
                  <Button variant="ghost" onClick={() => confirm(`Void ${i.number}?`) && patch(i, { status: "void" })}>Void</Button>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function InvoiceForm({ clients, engagements, onSaved }: { clients: Client[]; engagements: Engagement[]; onSaved: () => void }) {
  const [clientId, setClientId] = useState(clients[0]?.id ?? 0);
  const client = clients.find((c) => c.id === clientId);
  const [currency, setCurrency] = useState(client?.billing_currency ?? "INR");
  const [error, setError] = useState<string | null>(null);
  const clientEngagements = engagements.filter((e) => e.client_id === clientId);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      await api("/invoices", {
        method: "POST",
        body: {
          client_id: clientId,
          engagement_id: f.engagement_id ? Number(f.engagement_id) : null,
          issue_date: f.issue_date,
          due_date: f.due_date,
          currency,
          fx_rate_to_inr: currency === "INR" ? 1 : Number(f.fx),
          amount: Number(f.amount),
          status: f.status,
          description: f.description || null,
        },
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    }
  }

  return (
    <Card title="New invoice" className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Client">
          <select className="input" value={clientId} onChange={(e) => {
            const id = Number(e.target.value);
            setClientId(id);
            setCurrency(clients.find((c) => c.id === id)?.billing_currency ?? "INR");
          }}>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Engagement" hint="Links revenue to the right stream">
          <select name="engagement_id" className="input" key={clientId}>
            <option value="">—</option>
            {clientEngagements.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        </Field>
        <Field label="Issue date"><input name="issue_date" type="date" required className="input" defaultValue={todayISO()} /></Field>
        <Field label="Due date"><input name="due_date" type="date" required className="input" defaultValue={addDaysISO(15)} /></Field>
        <Field label="Currency">
          <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Amount *"><input name="amount" type="number" step="0.01" min="0.01" required className="input" /></Field>
        {currency !== "INR" && (
          <Field label={`₹ per 1 ${currency} *`} hint="Rate used to count this in INR revenue">
            <input name="fx" type="number" step="0.0001" min="0.0001" required className="input" />
          </Field>
        )}
        <Field label="Status">
          <select name="status" className="input" defaultValue="sent"><option value="sent">Sent</option><option value="draft">Draft</option></select>
        </Field>
        <div className="sm:col-span-2 lg:col-span-4"><Field label="Description"><input name="description" className="input" placeholder="e.g. Advance payment — 40% of milestone 1" /></Field></div>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4"><Button type="submit">Create invoice</Button><ErrorBox error={error} /></div>
      </form>
    </Card>
  );
}

function PaymentForm({ invoice, onDone, onCancel }: { invoice: Invoice; onDone: () => void; onCancel: () => void }) {
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      await api(`/invoices/${invoice.id}/payments`, {
        method: "POST",
        body: { amount: Number(f.amount), paid_date: f.paid_date, method: f.method || null, reference: f.reference || null },
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record payment");
    }
  }
  return (
    <Card title={`Record payment · ${invoice.number}`} className="mb-6">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={`Amount (${invoice.currency})`}><input name="amount" type="number" step="0.01" min="0.01" max={invoice.balance} required className="input" defaultValue={invoice.balance} /></Field>
        <Field label="Paid on"><input name="paid_date" type="date" required className="input" defaultValue={todayISO()} /></Field>
        <Field label="Method"><input name="method" className="input" placeholder="Bank transfer, UPI, Wise…" /></Field>
        <Field label="Reference"><input name="reference" className="input" placeholder="UTR / transaction ID" /></Field>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit">Save payment</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
          <ErrorBox error={error} />
        </div>
      </form>
    </Card>
  );
}
