"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { TALENT_ROLES } from "@/lib/format";
import { SITE } from "@/lib/site";

const label = "mb-1.5 block text-sm font-medium text-ink";

/** Mentor / reviewer / trainer / developer interest form (plan v2 §5 Careers). */
export function TalentForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState("");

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
      const res = await api<{ reference: string }>("/public/talent", {
        method: "POST",
        body: {
          role: str("role"),
          name: str("name"),
          email: str("email"),
          phone: str("phone"),
          linkedin_url: str("linkedin_url"),
          years_experience: str("years_experience") ? Number(str("years_experience")) : null,
          expertise: str("expertise"),
          message: str("message"),
          website: str("website"),
        },
      });
      setReference(res.reference);
      setStatus("done");
    } catch (err) {
      setError(err instanceof ApiError && err.status !== 0 ? err.message : `Couldn't send. Please email ${SITE.email}.`);
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-2xl border border-accent/40 bg-accent/5 p-8" role="status">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#0b6b58]">Received · {reference}</p>
        <h3 className="mt-2 font-display text-2xl font-semibold text-ink">Thanks — we&apos;ll be in touch.</h3>
        <p className="mt-3 text-muted">We review every profile and reply when there is a batch or project that fits your experience.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className={label} htmlFor="t-role">I&apos;m interested in *</label>
          <select id="t-role" name="role" required className="input" defaultValue="mentor">
            {TALENT_ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="t-name">Full name *</label>
          <input id="t-name" name="name" required minLength={2} maxLength={120} className="input" autoComplete="name" />
        </div>
        <div>
          <label className={label} htmlFor="t-email">Email *</label>
          <input id="t-email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label className={label} htmlFor="t-phone">Phone</label>
          <input id="t-phone" name="phone" type="tel" maxLength={40} className="input" autoComplete="tel" />
        </div>
        <div>
          <label className={label} htmlFor="t-years">Years of professional experience</label>
          <input id="t-years" name="years_experience" type="number" min={0} max={60} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className={label} htmlFor="t-linkedin">LinkedIn or portfolio</label>
          <input id="t-linkedin" name="linkedin_url" maxLength={300} className="input" placeholder="https://" />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="t-expertise">Your expertise *</label>
        <textarea
          id="t-expertise"
          name="expertise"
          required
          minLength={2}
          maxLength={2000}
          rows={3}
          className="input"
          placeholder="Stack, the kind of products you've shipped, any teaching or mentoring experience…"
        />
      </div>
      <div>
        <label className={label} htmlFor="t-message">Availability or anything else</label>
        <textarea id="t-message" name="message" maxLength={2000} rows={2} className="input" placeholder="e.g. weekday evenings, 4 hours a week" />
      </div>
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="t-website">Website</label>
        <input id="t-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={status === "sending"}
          className="rounded-full bg-brand-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Send"}
        </button>
      </div>
    </form>
  );
}
