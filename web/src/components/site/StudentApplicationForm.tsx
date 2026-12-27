"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatINR, SKILL_LEVELS } from "@/lib/format";
import { SITE } from "@/lib/site";
import type { Programme, PublicOptions } from "@/lib/types";

type Props = { programmes: Programme[]; options: PublicOptions };

const label = "mb-1.5 block text-sm font-medium text-ink";

/** Student registration (plan v2 §6B). Payment is collected after the team confirms the seat. */
export function StudentApplicationForm({ programmes, options }: Props) {
  const params = useSearchParams();
  const requested = params.get("programme");
  const first = programmes.find((p) => p.kind === "experience_month") ?? programmes[0];
  const [programmeSlug, setProgrammeSlug] = useState(requested ?? first?.slug ?? "");
  const [lastRequested, setLastRequested] = useState(requested);
  // A programme card's "Apply" link changes ?programme= without remounting this form.
  if (requested !== lastRequested) {
    setLastRequested(requested);
    if (requested && programmes.some((p) => p.slug === requested)) setProgrammeSlug(requested);
  }

  const programme = programmes.find((p) => p.slug === programmeSlug);
  const batches = programme?.upcoming_batches.filter((b) => b.seats_left > 0) ?? [];
  const [batchId, setBatchId] = useState<string>("");
  const [interests, setInterests] = useState<string[]>([]);
  const [utm, setUtm] = useState<{ utm_source?: string; utm_campaign?: string }>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [ack, setAck] = useState<{ reference: string; message: string } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setUtm({ utm_source: p.get("utm_source") ?? undefined, utm_campaign: p.get("utm_campaign") ?? undefined });
  }, []);

  if (!programmes.length) {
    return (
      <div className="rounded-2xl bg-canvas p-8">
        <h3 className="font-display text-xl font-semibold text-ink">Applications open soon</h3>
        <p className="mt-2 text-muted">
          Email <a className="text-brand-600 underline" href={`mailto:${SITE.email}?subject=Industry programme`}>{SITE.email}</a> and
          we&apos;ll tell you when the next batch opens.
        </p>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const str = (k: string) => {
      const v = (f.get(k) as string | null)?.trim();
      return v ? v : null;
    };
    setStatus("sending");
    setError(null);
    try {
      const res = await api<{ reference: string; message: string }>("/public/applications", {
        method: "POST",
        body: {
          name: str("name"),
          email: str("email"),
          phone: str("phone"),
          college: str("college"),
          course: str("course"),
          year_of_study: str("year_of_study"),
          interests,
          skill_level: str("skill_level"),
          programme_id: programme?.id,
          batch_id: batchId ? Number(batchId) : null,
          github_url: str("github_url"),
          linkedin_url: str("linkedin_url"),
          motivation: str("motivation"),
          accept_terms: f.get("accept_terms") === "on",
          source: "website",
          website: str("website"),
          ...utm,
        },
      });
      setAck(res);
      setStatus("done");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status !== 0
          ? err.message
          : `We couldn't send your application. Please email us at ${SITE.email}.`,
      );
      setStatus("idle");
    }
  }

  if (status === "done" && ack) {
    return (
      <div className="rounded-2xl border border-accent/40 bg-accent/5 p-8" role="status">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#0b6b58]">Application received · {ack.reference}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-ink">Thank you for applying.</h3>
        <p className="mt-3 text-muted">{ack.message}</p>
        <p className="mt-3 text-sm text-muted">
          Please don&apos;t pay anyone before you receive our confirmation email from {SITE.email}. Quote your reference in any message.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="programme">Programme *</label>
          <select
            id="programme"
            className="input"
            value={programmeSlug}
            onChange={(e) => {
              setProgrammeSlug(e.target.value);
              setBatchId("");
            }}
          >
            {programmes.map((p) => (
              <option key={p.slug} value={p.slug}>{p.name} — {formatINR(p.price_inr)}</option>
            ))}
          </select>
        </div>
        {programme?.kind !== "service" && (
          <div className="sm:col-span-2">
            <label className={label} htmlFor="batch">Batch</label>
            <select id="batch" className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              <option value="">{batches.length ? "Any upcoming batch" : "Next batch (we'll confirm dates)"}</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · starts {formatDate(b.start_date)} · {b.seats_left} seat{b.seats_left === 1 ? "" : "s"} left
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className={label} htmlFor="s-name">Full name *</label>
          <input id="s-name" name="name" required minLength={2} maxLength={120} className="input" autoComplete="name" />
        </div>
        <div>
          <label className={label} htmlFor="s-email">Email *</label>
          <input id="s-email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className={label} htmlFor="s-phone">Phone / WhatsApp *</label>
          <input id="s-phone" name="phone" type="tel" required minLength={8} maxLength={40} className="input" autoComplete="tel" />
        </div>
        <div>
          <label className={label} htmlFor="college">College *</label>
          <input id="college" name="college" required minLength={2} maxLength={200} className="input" />
        </div>
        <div>
          <label className={label} htmlFor="course">Course *</label>
          <input id="course" name="course" required minLength={2} maxLength={120} className="input" placeholder="B.E. CSE, BCA, MCA…" />
        </div>
        <div>
          <label className={label} htmlFor="year_of_study">Year of study *</label>
          <select id="year_of_study" name="year_of_study" required className="input" defaultValue="">
            <option value="" disabled>Select</option>
            {options.student_years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="skill_level">Current skill level *</label>
          <select id="skill_level" name="skill_level" required className="input" defaultValue="">
            <option value="" disabled>Select</option>
            {SKILL_LEVELS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <fieldset className="rounded-xl bg-canvas p-4">
        <legend className="px-1 text-sm font-medium text-ink">Technical interests</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {options.student_interests.map((i) => {
            const on = interests.includes(i);
            return (
              <button
                type="button"
                key={i}
                aria-pressed={on}
                onClick={() => setInterests((cur) => (on ? cur.filter((x) => x !== i) : [...cur, i]))}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-ink-soft hover:border-brand-200"}`}
              >
                {i}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="github_url">GitHub profile</label>
          <input id="github_url" name="github_url" maxLength={300} className="input" placeholder="https://github.com/…" />
        </div>
        <div>
          <label className={label} htmlFor="linkedin_url">LinkedIn profile</label>
          <input id="linkedin_url" name="linkedin_url" maxLength={300} className="input" placeholder="https://linkedin.com/in/…" />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="motivation">What do you want to get out of the programme?</label>
        <textarea id="motivation" name="motivation" rows={3} maxLength={2000} className="input" />
      </div>

      {/* Honeypot */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="s-website">Website</label>
        <input id="s-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-line p-4 text-sm">
        <input type="checkbox" name="accept_terms" required className="mt-0.5 h-4 w-4 accent-brand-600" />
        <span className="text-muted">
          I have read the <Link href="/programme-terms" className="font-medium text-brand-600 underline" target="_blank">programme terms and refund policy</Link>.
          I understand the programme is training and project experience — it is not a job, internship or placement guarantee.
        </span>
      </label>

      {error && <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          No payment now. We confirm your seat first, then send payment details. See our <a href="/privacy" className="underline">privacy policy</a>.
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-full bg-brand-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Submit application"}
        </button>
      </div>
    </form>
  );
}
