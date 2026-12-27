"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorBox, Field, Loading } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { ENROLMENT_STATUSES, formatDate, formatINR, humanize, REVIEW_STATUSES, todayISO } from "@/lib/format";
import type { Batch, Enrolment, Mentor } from "@/lib/types";

const NEXT_STEP: Partial<Record<Enrolment["status"], { to: Enrolment["status"]; label: string }>> = {
  applied: { to: "confirmed", label: "Confirm seat (send payment details)" },
};

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [e, setE] = useState<Enrolment | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Enrolment>(`/enrolments/${id}`)
      .then((en) => {
        setE(en);
        return Promise.all([api<Batch[]>(`/batches?programme_id=${en.programme_id}`), api<Mentor[]>("/mentors")]);
      })
      .then(([b, m]) => { setBatches(b); setMentors(m.filter((x) => x.is_active)); })
      .catch((err) => setError(err.message));
  }, [id]);
  useEffect(load, [load]);

  async function call(path: string, method: string, body?: unknown, note = "Saved") {
    setError(null);
    setSaved(null);
    try {
      setE(await api<Enrolment>(path, { method, body }));
      setSaved(note);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }
  const patch = (body: Partial<Enrolment>, note?: string) => call(`/enrolments/${id}`, "PATCH", body, note);

  if (!e) return error ? <ErrorBox error={error} /> : <Loading />;

  const batch = batches.find((b) => b.id === e.batch_id);
  const wa = e.phone.replace(/[^\d]/g, "");
  const next = NEXT_STEP[e.status];

  return (
    <>
      <Link href="/admin/students" className="text-sm text-muted hover:text-ink">← Students</Link>
      <div className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{e.name}</h1>
          <p className="mt-1 text-sm text-muted">
            <a className="text-brand-600 hover:underline" href={`mailto:${e.email}`}>{e.email}</a> ·{" "}
            <a className="hover:underline" href={`tel:${e.phone}`}>{e.phone}</a> ·{" "}
            <a className="hover:underline" href={`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </p>
          <p className="mt-1 text-sm text-muted">ZS-{String(e.id).padStart(4, "0")} · applied {formatDate(e.created_at)} via {humanize(e.source)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge value={e.status} />
          <Badge value={e.payment_status} label={`Fee ${e.payment_status}`} />
        </div>
      </div>
      <ErrorBox error={error} />
      {saved && <p className="mb-2 text-sm text-[#0b6b58]" role="status">✓ {saved}</p>}

      <div className="mt-4 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          <Card title="Status & batch">
            <div className="flex flex-wrap gap-2">
              {next && <Button onClick={() => patch({ status: next.to }, "Seat confirmed")}>{next.label}</Button>}
              <select
                className="input w-auto"
                value={e.status}
                onChange={(ev) => patch({ status: ev.target.value as Enrolment["status"] }, "Status updated")}
                aria-label="Status"
              >
                {ENROLMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Batch">
                <select
                  className="input"
                  value={e.batch_id ?? ""}
                  onChange={(ev) => patch({ batch_id: ev.target.value ? Number(ev.target.value) : null }, "Batch updated")}
                >
                  <option value="">No batch</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.seats_taken}/{b.capacity})</option>
                  ))}
                </select>
              </Field>
              <Field label="Mentor">
                <select
                  className="input"
                  value={e.mentor_id ?? ""}
                  onChange={(ev) => patch({ mentor_id: ev.target.value ? Number(ev.target.value) : null }, "Mentor assigned")}
                >
                  <option value="">Unassigned</option>
                  {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </Field>
              <Field label="Fee (₹)" hint="Copied from the programme price; change for discounts.">
                <input
                  key={e.fee_inr}
                  className="input"
                  type="number"
                  min={0}
                  defaultValue={e.fee_inr}
                  onBlur={(ev) => Number(ev.target.value) !== e.fee_inr && patch({ fee_inr: Number(ev.target.value) }, "Fee updated")}
                />
              </Field>
            </div>
            {e.status === "applied" && (
              <p className="mt-4 rounded-lg bg-canvas p-3 text-xs text-muted">
                After confirming, email the student the payment link and batch details. Record the payment below when it arrives — the student becomes &ldquo;Enrolled&rdquo; once the fee is fully paid.
              </p>
            )}
          </Card>

          <Card title="Progress & project review">
            <ProgressForm e={e} total={batch?.total_sessions ?? 0} onSave={(body) => patch(body, "Progress saved")} />
          </Card>

          <Card title="Feedback & notes">
            <form
              className="space-y-4"
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                const rating = f.get("feedback_rating") as string;
                patch({
                  feedback_rating: rating ? Number(rating) : null,
                  feedback_text: (f.get("feedback_text") as string) || null,
                  notes: (f.get("notes") as string) || null,
                }, "Notes saved");
              }}
            >
              <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                <Field label="Student rating">
                  <select name="feedback_rating" className="input" defaultValue={e.feedback_rating ?? ""}>
                    <option value="">—</option>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                  </select>
                </Field>
                <Field label="Student feedback">
                  <input name="feedback_text" className="input" defaultValue={e.feedback_text ?? ""} />
                </Field>
              </div>
              <Field label="Internal notes">
                <textarea name="notes" rows={3} className="input" defaultValue={e.notes ?? ""} />
              </Field>
              <Button type="submit" variant="secondary">Save</Button>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Fee & payments">
            <p className="text-sm text-muted">
              Paid <span className="font-semibold text-ink">{formatINR(e.amount_paid_inr)}</span> of {formatINR(e.fee_inr)} · balance{" "}
              <span className={e.balance_inr > 0 ? "font-semibold text-danger" : "font-semibold text-ink"}>{formatINR(e.balance_inr)}</span>
            </p>
            <PaymentForm e={e} onSubmit={(body, note) => call(`/enrolments/${id}/payments`, "POST", body, note)} />
            {e.payments.length > 0 && (
              <ul className="mt-4 divide-y divide-line text-sm">
                {e.payments.map((p) => (
                  <li key={p.id} className="flex justify-between py-2">
                    <span className="text-ink-soft">
                      {formatDate(p.paid_date)} · {p.method ?? "—"}
                      {p.reference && <span className="block text-xs text-muted">{p.reference}</span>}
                    </span>
                    <span className={p.kind === "refund" ? "font-medium text-danger" : "font-medium text-ink"}>
                      {p.kind === "refund" ? "−" : ""}{formatINR(p.amount_inr)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Certificate">
            {e.certificate_no ? (
              <div className="text-sm">
                <p className="font-display text-lg font-semibold text-ink">{e.certificate_no}</p>
                <p className="text-muted">Issued {formatDate(e.certificate_issued_on)}</p>
              </div>
            ) : e.certificate_eligible ? (
              <div className="space-y-3 text-sm">
                <p className="text-[#0b6b58]">✓ Meets all criteria: fee paid, attendance ≥ 75%, project reviewed with score ≥ 60.</p>
                <Button
                  onClick={() => {
                    if (confirm(`Issue a certificate to ${e.name}? This marks the programme completed.`)) {
                      call(`/enrolments/${id}/certificate`, "POST", undefined, "Certificate issued");
                    }
                  }}
                >
                  Issue certificate
                </Button>
              </div>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
                {e.certificate_gaps.map((g) => <li key={g}>{g}</li>)}
              </ul>
            )}
          </Card>

          <Card title="Application">
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted">Programme</dt><dd className="text-ink">{e.programme_name}</dd>
              <dt className="text-muted">College</dt><dd className="text-ink">{e.college}</dd>
              <dt className="text-muted">Course</dt><dd className="text-ink">{e.course} · {e.year_of_study}</dd>
              <dt className="text-muted">Skill level</dt><dd className="text-ink">{humanize(e.skill_level)}</dd>
              <dt className="text-muted">Interests</dt><dd className="text-ink">{e.interests.join(", ") || "—"}</dd>
              <dt className="text-muted">GitHub</dt>
              <dd className="truncate">{e.github_url ? <a className="text-brand-600 hover:underline" href={e.github_url} target="_blank" rel="noopener noreferrer">{e.github_url}</a> : "—"}</dd>
              <dt className="text-muted">LinkedIn</dt>
              <dd className="truncate">{e.linkedin_url ? <a className="text-brand-600 hover:underline" href={e.linkedin_url} target="_blank" rel="noopener noreferrer">{e.linkedin_url}</a> : "—"}</dd>
            </dl>
            {e.motivation && <p className="mt-4 whitespace-pre-line rounded-lg bg-canvas p-3 text-sm text-ink-soft">{e.motivation}</p>}
          </Card>
        </div>
      </div>
    </>
  );
}

function ProgressForm({ e, total, onSave }: { e: Enrolment; total: number; onSave: (body: Partial<Enrolment>) => void }) {
  return (
    <form
      key={`${e.id}-${e.sessions_attended}-${e.review_status}-${e.review_score}`}
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const str = (k: string) => ((f.get(k) as string) ?? "").trim() || null;
        const score = str("review_score");
        onSave({
          sessions_attended: Number(f.get("sessions_attended") || 0),
          project_title: str("project_title"),
          project_url: str("project_url"),
          review_status: f.get("review_status") as Enrolment["review_status"],
          review_score: score ? Number(score) : null,
          review_feedback: str("review_feedback"),
          resume_reviewed: f.get("resume_reviewed") === "on",
          mock_interview_done: f.get("mock_interview_done") === "on",
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`Sessions attended${total ? ` (of ${total})` : ""}`} hint={e.attendance_pct != null ? `${Math.round(e.attendance_pct)}% attendance` : "Assign a batch to track %"}>
          <input name="sessions_attended" type="number" min={0} max={200} className="input" defaultValue={e.sessions_attended} />
        </Field>
        <Field label="Review status">
          <select name="review_status" className="input" defaultValue={e.review_status}>
            {REVIEW_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </Field>
        <Field label="Score (0–100)" hint="60+ needed for certificate">
          <input name="review_score" type="number" min={0} max={100} className="input" defaultValue={e.review_score ?? ""} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project title">
          <input name="project_title" className="input" defaultValue={e.project_title ?? ""} />
        </Field>
        <Field label="Project / repository URL">
          <input name="project_url" className="input" defaultValue={e.project_url ?? ""} placeholder="https://github.com/…" />
        </Field>
      </div>
      <Field label="Mentor review feedback">
        <textarea name="review_feedback" rows={3} className="input" defaultValue={e.review_feedback ?? ""} />
      </Field>
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="resume_reviewed" defaultChecked={e.resume_reviewed} className="accent-brand-600" /> Resume reviewed</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="mock_interview_done" defaultChecked={e.mock_interview_done} className="accent-brand-600" /> Mock interview done</label>
      </div>
      <Button type="submit">Save progress</Button>
    </form>
  );
}

function PaymentForm({ e, onSubmit }: { e: Enrolment; onSubmit: (body: unknown, note: string) => void }) {
  const [kind, setKind] = useState<"payment" | "refund">("payment");
  const max = kind === "payment" ? e.balance_inr : e.amount_paid_inr;
  if (max <= 0 && kind === "payment" && e.amount_paid_inr <= 0) return null;
  return (
    <form
      key={`${e.amount_paid_inr}-${kind}`}
      className="mt-4 space-y-3 rounded-xl bg-canvas p-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        onSubmit(
          {
            kind,
            amount_inr: Number(f.get("amount_inr")),
            paid_date: f.get("paid_date") || null,
            method: (f.get("method") as string) || null,
            reference: (f.get("reference") as string) || null,
          },
          kind === "payment" ? "Payment recorded" : "Refund recorded",
        );
      }}
    >
      <div className="flex gap-2 text-sm">
        {(["payment", "refund"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            aria-pressed={kind === k}
            className={`rounded-full px-3 py-1 ${kind === k ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line"}`}
          >
            {k === "payment" ? "Record payment" : "Record refund"}
          </button>
        ))}
      </div>
      {max <= 0 ? (
        <p className="text-sm text-muted">{kind === "payment" ? "Fee fully paid." : "Nothing to refund."}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Amount (₹)">
              <input name="amount_inr" type="number" min={1} max={max} step="0.01" required className="input" defaultValue={max} />
            </Field>
            <Field label="Date">
              <input name="paid_date" type="date" className="input" defaultValue={todayISO()} />
            </Field>
            <Field label="Method">
              <select name="method" className="input" defaultValue="UPI">
                {["UPI", "Razorpay", "Bank transfer", "Card", "Cash"].map((m) => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Reference">
              <input name="reference" className="input" placeholder="UTR / payment ID" />
            </Field>
          </div>
          <Button type="submit" variant={kind === "refund" ? "danger" : "primary"}>
            {kind === "payment" ? "Save payment" : "Save refund"}
          </Button>
        </>
      )}
    </form>
  );
}
