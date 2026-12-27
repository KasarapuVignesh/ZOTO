"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { SITE } from "@/lib/site";
import type { PublicOptions } from "@/lib/types";

type Props = { options: PublicOptions; defaultService?: string };

const label = "mb-1.5 block text-sm font-medium text-ink";

export function EnquiryForm({ options, defaultService = "software_development" }: Props) {
  const [service, setService] = useState(defaultService);
  const [roles, setRoles] = useState<string[]>([]);
  const [wantsConsultation, setWantsConsultation] = useState(true);
  const [utm, setUtm] = useState<{ utm_source?: string; utm_campaign?: string }>({});
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [ack, setAck] = useState<{ reference: string; message: string } | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setUtm({
      utm_source: p.get("utm_source") ?? undefined,
      utm_campaign: p.get("utm_campaign") ?? undefined,
    });
  }, []);

  const isDedicated = service === "dedicated_team";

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
      const res = await api<{ reference: string; message: string }>("/public/enquiries", {
        method: "POST",
        body: {
          name: str("name"),
          company: str("company"),
          email: str("email"),
          phone: str("phone"),
          country: str("country"),
          service,
          roles_needed: isDedicated ? roles : [],
          team_size: isDedicated && str("team_size") ? Number(str("team_size")) : null,
          project_description: str("project_description"),
          budget_range: str("budget_range"),
          timeline: str("timeline"),
          wants_consultation: wantsConsultation,
          preferred_meeting_time: wantsConsultation ? str("preferred_meeting_time") : null,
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
          : `We couldn't send your enquiry. Please email us at ${SITE.email}.`,
      );
      setStatus("idle");
    }
  }

  if (status === "done" && ack) {
    return (
      <div className="rounded-2xl border border-accent/40 bg-accent/5 p-8" role="status">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Enquiry received · {ack.reference}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-ink">Thank you — we&apos;re on it.</h3>
        <p className="mt-3 text-muted">{ack.message}</p>
        <p className="mt-3 text-sm text-muted">
          Need to add something? Email <a className="text-brand-600 underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> and quote your reference.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8" noValidate={false}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="name">Your name *</label>
          <input id="name" name="name" required minLength={2} maxLength={120} className="input" autoComplete="name" />
        </div>
        <div>
          <label className={label} htmlFor="company">Company</label>
          <input id="company" name="company" maxLength={160} className="input" autoComplete="organization" />
        </div>
        <div>
          <label className={label} htmlFor="email">Business email *</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className={label} htmlFor="phone">Phone / WhatsApp</label>
          <input id="phone" name="phone" type="tel" maxLength={40} className="input" autoComplete="tel" />
        </div>
        <div>
          <label className={label} htmlFor="country">Country</label>
          <select id="country" name="country" className="input" defaultValue="">
            <option value="" disabled>Select country</option>
            {options.countries.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="service">What do you need? *</label>
          <select id="service" name="service" className="input" value={service} onChange={(e) => setService(e.target.value)}>
            {options.services.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {isDedicated && (
        <fieldset className="rounded-xl bg-canvas p-4">
          <legend className="px-1 text-sm font-medium text-ink">Roles you need</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.roles.map((r) => {
              const on = roles.includes(r);
              return (
                <button
                  type="button"
                  key={r}
                  aria-pressed={on}
                  onClick={() => setRoles((cur) => (on ? cur.filter((x) => x !== r) : [...cur, r]))}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white text-ink-soft hover:border-brand-200"}`}
                >
                  {r}
                </button>
              );
            })}
          </div>
          <div className="mt-4 max-w-[200px]">
            <label className={label} htmlFor="team_size">How many people?</label>
            <input id="team_size" name="team_size" type="number" min={1} max={50} className="input" />
          </div>
        </fieldset>
      )}

      <div>
        <label className={label} htmlFor="project_description">
          {isDedicated ? "Tell us about the team and the work *" : "Tell us about your project *"}
        </label>
        <textarea
          id="project_description"
          name="project_description"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          className="input"
          placeholder={
            isDedicated
              ? "Tech stack, seniority, time-zone overlap, how long you need them…"
              : "What you want to build, who it's for, any existing systems or designs…"
          }
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="budget_range">Estimated budget</label>
          <select id="budget_range" name="budget_range" className="input" defaultValue="">
            <option value="">Prefer not to say</option>
            {options.budget_ranges.map((b) => <option key={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="timeline">Expected timeline</label>
          <select id="timeline" name="timeline" className="input" defaultValue="">
            <option value="">Not sure</option>
            {options.timelines.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-line p-4">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-brand-600"
            checked={wantsConsultation}
            onChange={(e) => setWantsConsultation(e.target.checked)}
          />
          <span>
            <span className="font-medium text-ink">Book a free 30-minute consultation</span>
            <span className="block text-muted">Talk to a technical lead about scope, approach and cost. No obligation.</span>
          </span>
        </label>
        {wantsConsultation && (
          <input
            name="preferred_meeting_time"
            maxLength={120}
            className="input mt-3"
            placeholder="Preferred days/times and your time zone, e.g. Tue–Thu after 3pm GMT"
          />
        )}
      </div>

      {/* Honeypot: hidden from people, tempting for bots. */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {error && <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          We only use these details to reply to you. See our <a href="/privacy" className="underline">privacy policy</a>.
        </p>
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-full bg-brand-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}
