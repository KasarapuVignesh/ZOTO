"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { formatDate, formatINR, PROGRAMME_KIND_LABEL } from "@/lib/format";
import type { Batch, Programme, SyllabusBlock } from "@/lib/types";

const BATCH_STATUSES = ["open", "running", "completed", "cancelled"] as const;

/** Syllabus as plain text: a title line, then "- item" lines; blank line between blocks. */
const syllabusToText = (s: SyllabusBlock[]) => s.map((b) => [b.title, ...b.items.map((i) => `- ${i}`)].join("\n")).join("\n\n");
function textToSyllabus(text: string): SyllabusBlock[] {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.split("\n").map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length)
    .map(([title, ...rest]) => ({ title, items: rest.map((l) => l.replace(/^[-*]\s*/, "")) }));
}
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

export default function ProgrammesAdminPage() {
  const [programmes, setProgrammes] = useState<Programme[] | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Programme | "new" | null>(null);
  const [newBatch, setNewBatch] = useState(false);

  const load = useCallback(() => {
    Promise.all([api<Programme[]>("/programmes"), api<Batch[]>("/batches")])
      .then(([p, b]) => { setProgrammes(p); setBatches(b); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function patchBatch(b: Batch, body: Partial<Batch>) {
    setError(null);
    try {
      await api(`/batches/${b.id}`, { method: "PATCH", body });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  if (!programmes) return error ? <ErrorBox error={error} /> : <Loading />;
  const batchProgrammes = programmes.filter((p) => p.kind !== "service");

  return (
    <>
      <PageTitle title="Programmes & batches" sub="Fees and syllabus shown on the website, and the batches students can apply for.">
        <Button variant="secondary" onClick={() => setEditing(editing === "new" ? null : "new")}>+ Programme</Button>
        <Button onClick={() => setNewBatch((v) => !v)}>{newBatch ? "Close" : "+ New batch"}</Button>
      </PageTitle>
      <ErrorBox error={error} />

      {newBatch && <BatchForm programmes={batchProgrammes} onSaved={() => { setNewBatch(false); load(); }} />}

      <h2 className="mb-3 mt-2 text-sm font-semibold text-ink">Batches</h2>
      {batches.length === 0 ? (
        <Empty>No batches yet. Create one so students can pick it on the application form.</Empty>
      ) : (
        <Table head={["Batch", "Dates", "Seats", "Paid", "Collected", "Status", ""]}>
          {batches.map((b) => (
            <tr key={b.id}>
              <td className="px-4 py-3">
                <span className="font-medium text-ink">{b.name}</span>
                <span className="block text-xs text-muted">{b.programme_name} · {b.total_sessions} sessions</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">{formatDate(b.start_date)} – {formatDate(b.end_date)}</td>
              <td className="px-4 py-3">
                <span className="font-medium text-ink">{b.seats_taken}</span><span className="text-muted"> / {b.capacity}</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">{b.paid_count}</td>
              <td className="px-4 py-3 text-ink-soft">{formatINR(b.collected_inr)}</td>
              <td className="px-4 py-3">
                <select
                  className="input w-auto py-1 text-xs"
                  value={b.status}
                  onChange={(e) => patchBatch(b, { status: e.target.value as Batch["status"] })}
                  aria-label={`Status of ${b.name}`}
                >
                  {BATCH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
              <td className="px-4 py-3 text-right">
                <Link href={`/admin/students?batch_id=${b.id}`} className="text-xs font-medium text-brand-600 hover:underline">Students →</Link>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <h2 className="mb-3 mt-10 text-sm font-semibold text-ink">Programmes & services</h2>
      {editing === "new" && <ProgrammeForm onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />}
      <Table head={["Programme", "Type", "Fee", "Duration", "Payment link", "Website", ""]}>
        {programmes.map((p) => (
          <tr key={p.id}>
            <td className="px-4 py-3 font-medium text-ink">{p.name}</td>
            <td className="px-4 py-3 text-ink-soft">{PROGRAMME_KIND_LABEL[p.kind]}</td>
            <td className="px-4 py-3 text-ink">{formatINR(p.price_inr)}</td>
            <td className="px-4 py-3 text-ink-soft">{p.duration_label}</td>
            <td className="px-4 py-3 text-xs text-ink-soft">{p.payment_link ? "Set" : <span className="text-muted">Not set</span>}</td>
            <td className="px-4 py-3">{p.is_active ? <Badge value="active" label="Shown" /> : <Badge value="cancelled" label="Hidden" />}</td>
            <td className="px-4 py-3 text-right">
              <Button variant="ghost" onClick={() => setEditing(editing !== "new" && editing?.id === p.id ? null : p)}>Edit</Button>
            </td>
          </tr>
        ))}
      </Table>
      {editing && editing !== "new" && (
        <div className="mt-4">
          <ProgrammeForm key={editing.id} current={editing} onSaved={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
        </div>
      )}
    </>
  );
}

function BatchForm({ programmes, onSaved }: { programmes: Programme[]; onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Card title="New batch" className="mb-6">
      <form
        className="grid gap-4 sm:grid-cols-3"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const f = new FormData(ev.currentTarget);
          setError(null);
          try {
            await api("/batches", {
              method: "POST",
              body: {
                programme_id: Number(f.get("programme_id")),
                name: f.get("name"),
                start_date: f.get("start_date"),
                end_date: f.get("end_date"),
                capacity: Number(f.get("capacity")),
                total_sessions: Number(f.get("total_sessions")),
                schedule: f.get("schedule") || null,
                session_link: f.get("session_link") || null,
              },
            });
            onSaved();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not save");
          }
        }}
      >
        <Field label="Programme">
          <select name="programme_id" className="input" required>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Batch name"><input name="name" required className="input" placeholder="Full-stack — March 2027" /></Field>
        <Field label="Schedule (shown publicly)"><input name="schedule" className="input" placeholder="Mon–Thu, 7–9 pm IST · online" /></Field>
        <Field label="Start date"><input name="start_date" type="date" required className="input" /></Field>
        <Field label="End date"><input name="end_date" type="date" required className="input" /></Field>
        <Field label="Session link (private)"><input name="session_link" className="input" placeholder="Meet / Zoom link" /></Field>
        <Field label="Seats"><input name="capacity" type="number" min={1} max={500} defaultValue={20} required className="input" /></Field>
        <Field label="Live sessions"><input name="total_sessions" type="number" min={0} max={200} defaultValue={16} required className="input" /></Field>
        <div className="flex items-end"><Button type="submit">Create batch</Button></div>
        {error && <div className="sm:col-span-3"><ErrorBox error={error} /></div>}
      </form>
    </Card>
  );
}

function ProgrammeForm({ current, onSaved, onCancel }: { current?: Programme; onSaved: () => void; onCancel: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Card title={current ? `Edit: ${current.name}` : "New programme or service"} className="mb-6">
      <form
        className="space-y-4"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const f = new FormData(ev.currentTarget);
          const s = (k: string) => ((f.get(k) as string) ?? "").trim();
          setError(null);
          try {
            await api(current ? `/programmes/${current.id}` : "/programmes", {
              method: current ? "PUT" : "POST",
              body: {
                slug: s("slug"),
                name: s("name"),
                kind: s("kind"),
                track: current?.track ?? "fullstack",
                price_inr: Number(s("price_inr")),
                duration_label: s("duration_label"),
                summary: s("summary"),
                description: s("description"),
                syllabus: textToSyllabus(s("syllabus")),
                technologies: s("technologies").split(",").map((t) => t.trim()).filter(Boolean),
                includes: lines(s("includes")),
                payment_link: s("payment_link") || null,
                is_active: f.get("is_active") === "on",
                sort_order: Number(s("sort_order") || 0),
              },
            });
            onSaved();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not save");
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Name"><input name="name" required className="input" defaultValue={current?.name} /></Field>
          <Field label="URL slug"><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className="input" defaultValue={current?.slug} /></Field>
          <Field label="Type">
            <select name="kind" className="input" defaultValue={current?.kind ?? "service"}>
              {Object.entries(PROGRAMME_KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Fee (₹)"><input name="price_inr" type="number" min={0} required className="input" defaultValue={current?.price_inr} /></Field>
          <Field label="Duration label"><input name="duration_label" required maxLength={60} className="input" defaultValue={current?.duration_label} /></Field>
          <Field label="Sort order"><input name="sort_order" type="number" className="input" defaultValue={current?.sort_order ?? 0} /></Field>
        </div>
        <Field label="Summary (one or two sentences)"><input name="summary" required maxLength={400} className="input" defaultValue={current?.summary} /></Field>
        <Field label="Description"><textarea name="description" rows={2} className="input" defaultValue={current?.description} /></Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="What's included (one per line)">
            <textarea name="includes" rows={6} className="input" defaultValue={current?.includes.join("\n")} />
          </Field>
          <Field label="Syllabus" hint="Title line, then '- item' lines. Blank line between weeks/days.">
            <textarea name="syllabus" rows={6} className="input font-mono text-xs" defaultValue={current ? syllabusToText(current.syllabus) : ""} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Technologies (comma separated)"><input name="technologies" className="input" defaultValue={current?.technologies.join(", ")} /></Field>
          <Field label="Payment link (private)" hint="e.g. a Razorpay payment page — send it after confirming a seat.">
            <input name="payment_link" className="input" placeholder="https://rzp.io/…" defaultValue={current?.payment_link ?? ""} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={current?.is_active ?? true} className="accent-brand-600" /> Show on website and app
        </label>
        <ErrorBox error={error} />
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </Card>
  );
}
