"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CumulativeChart, Meter, MonthlyBars } from "@/components/admin/charts";
import { Card, ErrorBox, Loading, PageTitle } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatLakh, STAGES, STREAM_LABEL } from "@/lib/format";
import type { Dashboard } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function DashboardPage() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(Math.max(thisYear, 2027));
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    setData(null);
    api<Dashboard>(`/dashboard?year=${year}`).then(setData).catch((e) => setError(e.message));
  }, [year]);

  const lastMonth = year < thisYear ? 12 : year > thisYear ? 0 : new Date().getMonth() + 1;

  return (
    <>
      <PageTitle title="Revenue dashboard" sub="Invoiced, collected and pipeline — tracked against the yearly target.">
        <select className="input w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
          {[thisYear - 1, thisYear, thisYear + 1, 2027].filter((v, i, a) => a.indexOf(v) === i).sort().map((y) => <option key={y}>{y}</option>)}
        </select>
      </PageTitle>
      <ErrorBox error={error} />
      {!data ? !error && <Loading /> : (
        <div className="space-y-6">
          {/* Alerts: the daily to-do list */}
          <Alerts d={data} />

          {/* Hero: progress to target */}
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Invoiced in {data.year}</p>
                <p className="font-display text-4xl font-semibold text-ink">
                  {formatLakh(data.invoiced)} <span className="text-lg font-normal text-muted">of {formatLakh(data.target_total)}</span>
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-ink"><span className="font-semibold">{data.progress_pct}%</span> of target</p>
                <p className="text-muted">Plan by today: {data.expected_pct_by_today}%</p>
              </div>
            </div>
            <div className="mt-4"><Meter value={data.invoiced} max={data.target_total} expected={data.expected_pct_by_today} /></div>
            <p className="mt-3 text-sm text-muted">
              {data.progress_pct >= data.expected_pct_by_today
                ? "On or ahead of plan. Keep the pipeline full for next quarter."
                : `Behind plan. To still hit the target you need to invoice about ${formatLakh(data.required_monthly_run_rate)} every month for the rest of the year.`}
            </p>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Cash collected" value={formatLakh(data.collected)} note="Payments received this year" />
            <Stat label="Outstanding" value={formatLakh(data.outstanding)} note={data.overdue ? `${formatLakh(data.overdue)} overdue` : "Nothing overdue"} warn={data.overdue > 0} />
            <Stat
              label="Monthly recurring revenue"
              value={formatLakh(data.mrr)}
              note={data.mrr_gross_margin != null ? `${Math.round(data.mrr_gross_margin * 100)}% gross margin` : "Active retainers & dedicated teams"}
            />
            <Stat label="Weighted pipeline" value={formatLakh(data.weighted_pipeline_value)} note={`${formatLakh(data.pipeline_value)} unweighted`} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="Cumulative revenue vs plan">
              <CumulativeChart months={data.months} lastMonth={lastMonth} />
            </Card>
            <Card
              title="Invoiced vs collected by month"
              action={<button className="text-xs font-medium text-brand-600 hover:underline" onClick={() => setShowTable((s) => !s)}>{showTable ? "Hide table" : "Show as table"}</button>}
            >
              <MonthlyBars months={data.months} />
            </Card>
          </div>

          {showTable && (
            <Card title="Monthly figures">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-right text-sm">
                  <thead className="text-xs uppercase text-muted">
                    <tr><th className="py-2 text-left">Month</th><th>Invoiced</th><th>Collected</th><th>Cumulative</th><th>Plan</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.months.map((m) => (
                      <tr key={m.month}>
                        <td className="py-2 text-left">{MONTHS[m.month - 1]}</td>
                        <td>{formatINR(m.invoiced)}</td>
                        <td>{formatINR(m.collected)}</td>
                        <td>{formatINR(m.cumulative_invoiced)}</td>
                        <td className="text-muted">{formatINR(m.cumulative_target)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Revenue streams" className="xl:col-span-2">
              <div className="space-y-5">
                {data.streams.map((s) => (
                  <div key={s.stream}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-ink">{STREAM_LABEL[s.stream] ?? s.stream}</span>
                      <span className="text-muted">
                        <span className="font-medium text-ink">{formatLakh(s.invoiced)}</span> / {formatLakh(s.target)}
                      </span>
                    </div>
                    <Meter value={s.invoiced} max={s.target} />
                  </div>
                ))}
              </div>
            </Card>
            <Card title="This month's funnel">
              <dl className="space-y-3 text-sm">
                {(["leads", "meetings", "proposals"] as const).map((k) => {
                  const v = data.funnel_this_month[k];
                  const t = data.funnel_this_month.targets[k];
                  return (
                    <div key={k} className="flex items-center justify-between">
                      <dt className="capitalize text-ink-soft">{k === "leads" ? "New leads" : k}</dt>
                      <dd>
                        <span className="font-semibold text-ink">{v}</span>
                        <span className="text-muted"> / {t}+ target</span>
                        <span className="ml-2" aria-label={v >= t ? "on target" : "below target"}>{v >= t ? "✓" : "·"}</span>
                      </dd>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <dt className="text-ink-soft">Deals won</dt>
                  <dd className="font-semibold text-ink">{data.funnel_this_month.won}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-soft">Win rate (all time)</dt>
                  <dd className="font-semibold text-ink">{data.win_rate != null ? `${Math.round(data.win_rate * 100)}%` : "—"}</dd>
                </div>
              </dl>
            </Card>
          </div>

          <Mentorship d={data} />
          <Students d={data} />

          <Card title="Pipeline by stage" action={<Link href="/admin/leads" className="text-xs font-medium text-brand-600 hover:underline">Open leads →</Link>}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {STAGES.map((s) => (
                <Link key={s.value} href={`/admin/leads?stage=${s.value}`} className="rounded-xl bg-canvas p-3 transition hover:bg-brand-50">
                  <p className="text-xs text-muted">{s.label}</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-ink">{data.pipeline_by_stage[s.value] ?? 0}</p>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function Stat({ label, value, note, warn = false }: { label: string; value: string; note: string; warn?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-ink">{value}</p>
      <p className={`mt-1 text-xs ${warn ? "font-medium text-danger" : "text-muted"}`}>{warn && "⚠ "}{note}</p>
    </div>
  );
}

function Alerts({ d }: { d: Dashboard }) {
  const items = [
    d.new_leads_unanswered > 0 && { href: "/admin/leads?stage=new", text: `${d.new_leads_unanswered} new lead${d.new_leads_unanswered > 1 ? "s" : ""} waiting for a reply — answer within the hour.` },
    d.follow_ups_due > 0 && { href: "/admin/leads?follow_up_due=true", text: `${d.follow_ups_due} follow-up${d.follow_ups_due > 1 ? "s" : ""} due today or earlier.` },
    d.overdue > 0 && { href: "/admin/invoices?unpaid_only=true", text: `${formatLakh(d.overdue)} in overdue invoices — send reminders.` },
    d.mentorship.awaiting_payment > 0 && { href: "/admin/sessions", text: `${d.mentorship.awaiting_payment} accepted mentor session${d.mentorship.awaiting_payment > 1 ? "s" : ""} waiting for payment — check and record payments.` },
    d.mentorship.payouts_due > 0 && { href: "/admin/sessions", text: `${formatINR(d.mentorship.payouts_due)} owed to mentors for completed sessions.` },
    d.students.awaiting_review > 0 && { href: "/admin/students?status=applied", text: `${d.students.awaiting_review} student application${d.students.awaiting_review > 1 ? "s" : ""} to review — reply within two working days.` },
    d.students.awaiting_payment > 0 && { href: "/admin/students?status=confirmed", text: `${d.students.awaiting_payment} confirmed student${d.students.awaiting_payment > 1 ? "s" : ""} still to pay.` },
  ].filter(Boolean) as { href: string; text: string }[];
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <Link key={i.text} href={i.href} className="flex items-center gap-3 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-ink hover:bg-warn/15">
          <span aria-hidden>⚠</span><span className="sr-only">Action needed:</span>{i.text}
        </Link>
      ))}
    </div>
  );
}

function Mentorship({ d }: { d: Dashboard }) {
  const m = d.mentorship;
  const items = [
    { label: "Sessions completed this month", value: `${m.completed_this_month} / ${m.target_sessions}` },
    { label: "New requests this month", value: String(m.requests_this_month) },
    { label: "Collected this month", value: formatINR(m.revenue_this_month) },
    { label: "Waiting on mentors", value: String(m.awaiting_mentor) },
    { label: "Confirmed upcoming", value: String(m.upcoming) },
    { label: "Owed to mentors", value: formatINR(m.payouts_due) },
    { label: "Students in the app", value: String(m.students_registered) },
    { label: "Bookable mentors", value: String(m.mentors_bookable) },
  ];
  return (
    <Card title="Mentorship (app)" action={<Link href="/admin/sessions" className="text-xs font-medium text-brand-600 hover:underline">Open sessions →</Link>}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="rounded-xl bg-canvas p-3">
            <dt className="text-xs text-muted">{i.label}</dt>
            <dd className="mt-1 font-display text-xl font-semibold text-ink">{i.value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Students({ d }: { d: Dashboard }) {
  const s = d.students;
  const rows = [
    { label: "Applications this month", value: s.applications_this_month, target: s.targets.applications },
    { label: "Paid enrolments this month", value: s.paid_enrolments_this_month, target: s.targets.paid_enrolments },
  ];
  return (
    <Card title="Industry programmes" action={<Link href="/admin/students" className="text-xs font-medium text-brand-600 hover:underline">Open students →</Link>}>
      <div className="grid gap-6 md:grid-cols-3">
        <dl className="space-y-3 text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between">
              <dt className="text-ink-soft">{r.label}</dt>
              <dd>
                <span className="font-semibold text-ink">{r.value}</span>
                <span className="text-muted"> / {r.target}+ target</span>
                <span className="ml-2" aria-label={r.value >= r.target ? "on target" : "below target"}>{r.value >= r.target ? "✓" : "·"}</span>
              </dd>
            </div>
          ))}
        </dl>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-ink-soft">Active students</dt><dd className="font-semibold text-ink">{s.active_students}</dd></div>
          <div className="flex justify-between">
            <dt className="text-ink-soft">Completion rate</dt>
            <dd className="font-semibold text-ink">{s.completion_rate != null ? `${Math.round(s.completion_rate * 100)}%` : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-soft">Average feedback</dt>
            <dd className="font-semibold text-ink">{s.avg_feedback != null ? `${s.avg_feedback.toFixed(1)} / 5` : "—"}</dd>
          </div>
        </dl>
        <div className="rounded-xl bg-canvas p-4 text-sm">
          <p className="text-xs text-muted">Next batch</p>
          {s.next_batch ? (
            <>
              <p className="mt-1 font-semibold text-ink">{s.next_batch.name}</p>
              <p className="text-muted">Starts {formatDate(s.next_batch.start_date)}</p>
              <p className="mt-2 text-ink">
                <span className="font-semibold">{s.next_batch.seats_taken}</span> / {s.next_batch.capacity} seats taken
              </p>
            </>
          ) : (
            <p className="mt-1 text-muted">No open batch. <Link href="/admin/programmes" className="text-brand-600 underline">Plan one</Link>.</p>
          )}
        </div>
      </div>
    </Card>
  );
}
