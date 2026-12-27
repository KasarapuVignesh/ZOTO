"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { formatDate, formatINR, todayISO } from "@/lib/format";
import type { Booking } from "@/lib/types";

const FILTERS = [
  { value: "action", label: "Needs action" },
  { value: "requested", label: "Waiting on mentor" },
  { value: "accepted", label: "Awaiting payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "all", label: "All" },
];

const STATUS_LABEL: Record<string, string> = {
  requested: "Waiting on mentor",
  accepted: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};
const STATUS_BADGE: Record<string, string> = {
  requested: "new", accepted: "pending", confirmed: "active", completed: "completed", declined: "lost", cancelled: "cancelled",
};

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

/** ISO -> value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function SessionsPage() {
  const [filter, setFilter] = useState("action");
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const load = useCallback(() => {
    const qs = filter === "action" ? "needs_action=true" : filter === "all" ? "" : `status=${filter}`;
    api<{ items: Booking[] }>(`/bookings?${qs}`).then((r) => { setRows(r.items); setError(null); }, (e) => setError(e.message));
  }, [filter]);
  useEffect(load, [load]);

  const replace = (b: Booking) => setRows((rs) => rs?.map((r) => (r.id === b.id ? b : r)) ?? null);

  return (
    <>
      <PageTitle
        title="Mentor sessions"
        sub="1:1 sessions students book in the app. Mentor accepts → you check and record the payment → session happens → mentor completes → you pay the mentor their share."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => { setFilter(f.value); setOpen(null); }}
            className={`rounded-full border px-3 py-1.5 text-sm ${filter === f.value ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-ink-soft hover:border-ink"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <ErrorBox error={error} />
      {!rows ? (
        !error && <Loading />
      ) : rows.length === 0 ? (
        <Empty>{filter === "action" ? "Nothing needs you right now." : "No sessions here yet."}</Empty>
      ) : (
        <Table head={["Session", "Student → mentor", "When", "Fee", "Status", ""]}>
          {rows.map((b) => (
            <Row key={b.id} b={b} open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)} onChange={replace} />
          ))}
        </Table>
      )}
    </>
  );
}

function Row({ b, open, onToggle, onChange }: { b: Booking; open: boolean; onToggle: () => void; onChange: (b: Booking) => void }) {
  const owed = b.status === "completed" && b.payment_status === "paid" && b.payout_status === "pending";
  return (
    <>
      <tr className={open ? "bg-canvas" : undefined}>
        <td className="px-4 py-3">
          <span className="font-medium text-ink">{b.code}</span>
          <span className="block max-w-[240px] truncate text-xs text-muted">{b.service_name} · {b.topic}</span>
        </td>
        <td className="px-4 py-3 text-ink-soft">
          {b.student.name} → {b.mentor.name}
          <span className="block text-xs text-muted">{b.student.college ?? ""}</span>
        </td>
        <td className="px-4 py-3 text-ink-soft">{b.scheduled_at ? when(b.scheduled_at) : <span className="text-xs">Suggested: {b.preferred_time ?? "—"}</span>}</td>
        <td className="px-4 py-3">
          <span className="text-ink">{formatINR(b.fee_inr)}</span>
          <span className="block text-xs text-muted">
            {b.payment_status}
            {owed && <span className="text-warn"> · mentor owed {formatINR(b.mentor_payout_inr)}</span>}
            {b.payout_status === "paid" && " · mentor paid"}
          </span>
        </td>
        <td className="px-4 py-3"><Badge value={STATUS_BADGE[b.status]} label={STATUS_LABEL[b.status]} /></td>
        <td className="px-4 py-3 text-right"><Button variant="ghost" onClick={onToggle}>{open ? "Close" : "Manage"}</Button></td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="bg-canvas px-4 pb-5">
            <Manage b={b} onChange={onChange} />
          </td>
        </tr>
      )}
    </>
  );
}

function Manage({ b, onChange }: { b: Booking; onChange: (b: Booking) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isOpen = ["requested", "accepted", "confirmed"].includes(b.status);

  async function act(sub: string, body: unknown, method = "POST", confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await api<Booking>(`/bookings/${b.id}${sub}`, { method, body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 pt-2 lg:grid-cols-3">
      <Card title="Details">
        <dl className="space-y-1.5 text-sm">
          <Item k="Student" v={`${b.student.name} · ${b.student.email ?? ""} · ${b.student.phone ?? ""}`} />
          <Item k="Course" v={[b.student.course, b.student.year_of_study, b.student.college].filter(Boolean).join(", ")} />
          <Item k="GitHub" v={b.student.github_url} />
          <Item k="Topic" v={b.topic} />
          <Item k="Details" v={b.details} />
          <Item k="Meeting" v={b.meeting_link} />
          <Item k="Paid" v={b.paid_on ? `${formatINR(b.amount_paid_inr)} on ${formatDate(b.paid_on)}${b.payment_ref ? ` · ${b.payment_ref}` : ""}` : null} />
          <Item k="Refunded" v={b.refunded_inr ? `${formatINR(b.refunded_inr)}` : null} />
          <Item k="Mentor notes" v={b.mentor_notes} />
          <Item k="Rating" v={b.student_rating ? `${"★".repeat(b.student_rating)} ${b.student_feedback ?? ""}` : null} />
          <Item k="Declined" v={b.decline_reason} />
        </dl>
      </Card>

      <div className="space-y-4">
        {b.payment_status === "unpaid" && isOpen && (
          <Card title="Record payment">
            <form
              className="space-y-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                act("/payment", { amount_inr: Number(f.get("amount")), paid_on: f.get("paid_on"), reference: String(f.get("ref") ?? "").trim() || null });
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="Amount (₹)"><input name="amount" type="number" min={1} required className="input" defaultValue={b.fee_inr} /></Field>
                <Field label="Received on"><input name="paid_on" type="date" required className="input" defaultValue={todayISO()} /></Field>
              </div>
              <Field label="Reference (Razorpay / UPI)"><input name="ref" className="input" /></Field>
              <Button type="submit" disabled={busy}>Record payment</Button>
            </form>
          </Card>
        )}
        {b.status === "completed" && b.payment_status === "paid" && b.payout_status === "pending" && (
          <Card title="Pay the mentor">
            <p className="mb-3 text-sm text-ink-soft">Transfer {formatINR(b.mentor_payout_inr)} to {b.mentor.name}, then mark it paid.</p>
            <Button disabled={busy} onClick={() => act("/payout", { paid_on: todayISO() })}>Mark mentor paid</Button>
          </Card>
        )}
        <Card title="Internal notes">
          <form
            className="space-y-3"
            onSubmit={(ev) => {
              ev.preventDefault();
              act("", { admin_notes: String(new FormData(ev.currentTarget).get("notes") ?? "") }, "PATCH");
            }}
          >
            <textarea name="notes" rows={3} className="input" defaultValue={b.admin_notes ?? ""} />
            <Button type="submit" variant="secondary" disabled={busy}>Save notes</Button>
          </form>
        </Card>
      </div>

      <div className="space-y-4">
        {isOpen && (
          <Card title="Schedule">
            <form
              className="space-y-3"
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = new FormData(ev.currentTarget);
                const at = String(f.get("at") ?? "");
                const link = String(f.get("link") ?? "").trim();
                const body: Record<string, string> = {};
                if (at && new Date(at).toISOString() !== b.scheduled_at) body.scheduled_at = new Date(at).toISOString();
                if (link && link !== b.meeting_link) body.meeting_link = link;
                act("", body, "PATCH");
              }}
            >
              <Field label="Time (your time zone)"><input name="at" type="datetime-local" className="input" defaultValue={toLocalInput(b.scheduled_at)} /></Field>
              <Field label="Meeting link"><input name="link" type="url" className="input" defaultValue={b.meeting_link ?? ""} placeholder="https://meet.google.com/…" /></Field>
              <Button type="submit" variant="secondary" disabled={busy}>Save schedule</Button>
            </form>
          </Card>
        )}
        <Card title="Cancel or refund">
          <div className="flex flex-wrap gap-2">
            {b.payment_status === "paid" && b.payout_status !== "paid" && (
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => act("/refund", { amount_inr: b.amount_paid_inr, refunded_on: todayISO() }, "POST", `Record a full refund of ${formatINR(b.amount_paid_inr)}? Only after the money has been sent back.`)}
              >
                Record full refund
              </Button>
            )}
            {isOpen && b.payment_status === "unpaid" && (
              <Button variant="danger" disabled={busy} onClick={() => act("", { status: "cancelled" }, "PATCH", "Cancel this session? The time slot is released.")}>
                Cancel session
              </Button>
            )}
            {!isOpen && b.payment_status !== "paid" && <p className="text-sm text-muted">Nothing to do.</p>}
          </div>
          <p className="mt-3 text-xs text-muted">Refunds follow the programme terms. Mentors who are already paid can&apos;t be refunded here.</p>
        </Card>
        <ErrorBox error={error} />
      </div>
    </div>
  );
}

function Item({ k, v }: { k: string; v: string | null | undefined }) {
  if (!v) return null;
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-muted">{k}</dt>
      <dd className="break-words text-ink">{v}</dd>
    </div>
  );
}
