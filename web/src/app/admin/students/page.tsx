"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Badge, Empty, ErrorBox, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { ENROLMENT_STATUSES, formatDate, formatINR } from "@/lib/format";
import type { Batch, Enrolment, Programme } from "@/lib/types";

export default function StudentsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Students />
    </Suspense>
  );
}

function Students() {
  const params = useSearchParams();
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [programmeId, setProgrammeId] = useState(params.get("programme_id") ?? "");
  const [batchId, setBatchId] = useState(params.get("batch_id") ?? "");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [data, setData] = useState<{ items: Enrolment[]; total: number } | null>(null);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api<Programme[]>("/programmes"), api<Batch[]>("/batches")])
      .then(([p, b]) => { setProgrammes(p); setBatches(b); })
      .catch((e) => setError(e.message));
  }, []);

  const load = useCallback(() => {
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (programmeId) qs.set("programme_id", programmeId);
    if (batchId) qs.set("batch_id", batchId);
    if (query) qs.set("q", query);
    api<{ items: Enrolment[]; total: number }>(`/enrolments?${qs}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [status, programmeId, batchId, query]);
  useEffect(load, [load]);

  const visibleBatches = programmeId ? batches.filter((b) => String(b.programme_id) === programmeId) : batches;

  return (
    <>
      <PageTitle
        title="Students"
        sub={data ? `${data.total} application${data.total === 1 ? "" : "s"} · reply to new applications within two working days` : undefined}
      />
      <ErrorBox error={error} />
      <div className="mb-4 flex flex-wrap gap-2">
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {ENROLMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select
          className="input w-auto"
          value={programmeId}
          onChange={(e) => { setProgrammeId(e.target.value); setBatchId(""); }}
          aria-label="Programme"
        >
          <option value="">All programmes</option>
          {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="input w-auto" value={batchId} onChange={(e) => setBatchId(e.target.value)} aria-label="Batch">
          <option value="">All batches</option>
          {visibleBatches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="flex gap-2">
          <input className="input w-56" placeholder="Name, email, phone or college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </form>
      </div>

      {!data ? !error && <Loading /> : data.items.length === 0 ? (
        <Empty>No students match. Applications from the website and the app appear here.</Empty>
      ) : (
        <Table head={["Student", "Programme / batch", "Applied", "Status", "Fee", "Attendance", "Project", "Certificate"]}>
          {data.items.map((e) => (
            <tr key={e.id} className="hover:bg-canvas/60">
              <td className="px-4 py-3">
                <Link href={`/admin/students/${e.id}`} className="font-medium text-ink hover:text-brand-600">{e.name}</Link>
                <span className="block text-xs text-muted">{e.college} · {e.year_of_study}</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">
                {e.programme_name}
                <span className="block text-xs text-muted">{e.batch_name ?? "No batch yet"}</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">{formatDate(e.created_at)}</td>
              <td className="px-4 py-3"><Badge value={e.status} /></td>
              <td className="px-4 py-3">
                <Badge value={e.payment_status} />
                <span className="block text-xs text-muted">{formatINR(e.amount_paid_inr)} / {formatINR(e.fee_inr)}</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">{e.attendance_pct != null ? `${Math.round(e.attendance_pct)}%` : "—"}</td>
              <td className="px-4 py-3">
                <Badge value={e.review_status} />
                {e.review_score != null && <span className="block text-xs text-muted">Score {e.review_score}</span>}
              </td>
              <td className="px-4 py-3 text-xs text-ink-soft">
                {e.certificate_no ?? (e.certificate_eligible ? <span className="font-medium text-[#0b6b58]">Ready to issue</span> : "—")}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
