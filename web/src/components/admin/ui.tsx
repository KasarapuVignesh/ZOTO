"use client";

import { humanize } from "@/lib/format";

export function PageTitle({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, children, className = "", action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    secondary: "border border-line bg-white text-ink hover:border-ink",
    danger: "border border-danger/30 bg-white text-danger hover:bg-danger/5",
    ghost: "text-muted hover:bg-canvas hover:text-ink",
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function ErrorBox({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</p>;
}

export function Loading() {
  return <p className="py-10 text-center text-sm text-muted">Loading…</p>;
}

const STAGE_STYLE: Record<string, string> = {
  new: "bg-brand-50 text-brand-700",
  contacted: "bg-sky-50 text-sky-700",
  meeting_scheduled: "bg-violet-50 text-violet-700",
  proposal_sent: "bg-amber-50 text-amber-800",
  negotiation: "bg-orange-50 text-orange-800",
  won: "bg-emerald-50 text-emerald-700",
  lost: "bg-zinc-100 text-zinc-600",
  // invoices / engagements
  draft: "bg-zinc-100 text-zinc-600",
  sent: "bg-sky-50 text-sky-700",
  paid: "bg-emerald-50 text-emerald-700",
  void: "bg-zinc-100 text-zinc-500 line-through",
  overdue: "bg-red-50 text-red-700",
  active: "bg-emerald-50 text-emerald-700",
  proposed: "bg-brand-50 text-brand-700",
  paused: "bg-amber-50 text-amber-800",
  completed: "bg-zinc-100 text-zinc-600",
  cancelled: "bg-zinc-100 text-zinc-500",
  // students
  applied: "bg-brand-50 text-brand-700",
  confirmed: "bg-amber-50 text-amber-800",
  enrolled: "bg-emerald-50 text-emerald-700",
  dropped: "bg-zinc-100 text-zinc-600",
  rejected: "bg-zinc-100 text-zinc-500",
  refunded: "bg-zinc-100 text-zinc-600",
  pending: "bg-amber-50 text-amber-800",
  partial: "bg-sky-50 text-sky-700",
  open: "bg-emerald-50 text-emerald-700",
  running: "bg-sky-50 text-sky-700",
  not_submitted: "bg-zinc-100 text-zinc-600",
  submitted: "bg-amber-50 text-amber-800",
  reviewed: "bg-emerald-50 text-emerald-700",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STAGE_STYLE[value] ?? "bg-canvas text-ink-soft"}`}>
      {label ?? humanize(value)}
    </span>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-muted">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}
