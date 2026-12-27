"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle, Table } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { formatDate, formatINR, humanize } from "@/lib/format";
import type { Mentor, Programme, Talent } from "@/lib/types";

const TALENT_STATUSES = ["new", "contacted", "onboarded", "declined"] as const;

export default function MentorsPage() {
  const [mentors, setMentors] = useState<Mentor[] | null>(null);
  const [talent, setTalent] = useState<Talent[]>([]);
  const [services, setServices] = useState<Programme[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Mentor | "new" | null>(null);

  const load = useCallback(() => {
    Promise.all([api<Mentor[]>("/mentors"), api<Talent[]>("/talent"), api<Programme[]>("/programmes")])
      .then(([m, t, p]) => { setMentors(m); setTalent(t); setServices(p.filter((x) => x.kind === "service" && x.is_active)); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function setTalentStatus(t: Talent, status: Talent["status"]) {
    try {
      await api(`/talent/${t.id}`, { method: "PATCH", body: { status } });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  if (!mentors) return error ? <ErrorBox error={error} /> : <Loading />;

  return (
    <>
      <PageTitle title="Mentors, prices & talent" sub="Public mentors are listed in the app (students book them) and on the programmes page. Only list genuine mentors, with their permission and a signed mentor agreement.">
        <Button onClick={() => setEditing(editing === "new" ? null : "new")}>{editing === "new" ? "Close" : "+ Mentor"}</Button>
      </PageTitle>
      <ErrorBox error={error} />
      {editing && (
        <MentorForm
          key={editing === "new" ? "new" : editing.id}
          current={editing === "new" ? undefined : editing}
          services={services}
          onSaved={() => { setEditing(null); load(); }}
          onCancel={() => setEditing(null)}
        />
      )}

      {mentors.length === 0 ? (
        <Empty>No mentors yet. Until you add public mentors, the website shows your mentor selection criteria instead.</Empty>
      ) : (
        <Table head={["Mentor", "Experience", "Expertise", "Prices", "Share", "App login", "Listed", ""]}>
          {mentors.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-3">
                <span className="font-medium text-ink">{m.name}</span>
                <span className="block text-xs text-muted">{[m.title, m.company].filter(Boolean).join(" · ") || "—"}</span>
              </td>
              <td className="px-4 py-3 text-ink-soft">{m.years_experience != null ? `${m.years_experience} yrs` : "—"}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">{m.expertise.join(", ") || "—"}</td>
              <td className="px-4 py-3 text-xs text-ink-soft">
                {services.map((svc) => (
                  <span key={svc.slug} className="block whitespace-nowrap">
                    {svc.name.split(" ").slice(-2).join(" ")}: {formatINR(m.prices?.[svc.slug] ?? svc.price_inr)}
                    {m.prices?.[svc.slug] != null && <span className="text-brand-600"> *</span>}
                  </span>
                ))}
              </td>
              <td className="px-4 py-3 text-ink-soft">{m.payout_pct ?? 60}%</td>
              <td className="px-4 py-3 text-xs text-ink-soft">{m.account_email ?? <span className="text-warn">None</span>}</td>
              <td className="px-4 py-3">
                {!m.is_active ? <Badge value="cancelled" label="Inactive" /> : m.is_public ? <Badge value="active" label={m.accepting_bookings ? "Bookable" : "Listed · paused"} /> : <Badge value="draft" label="Internal" />}
              </td>
              <td className="px-4 py-3 text-right"><Button variant="ghost" onClick={() => setEditing(m)}>Edit</Button></td>
            </tr>
          ))}
        </Table>
      )}

      <h2 className="mb-3 mt-10 text-sm font-semibold text-ink">Interest from the careers page</h2>
      {talent.length === 0 ? (
        <Empty>No applications yet. Mentor, reviewer, trainer and developer interest from the careers page lands here.</Empty>
      ) : (
        <Table head={["Name", "Role", "Experience", "Expertise", "Received", "Status"]}>
          {talent.map((t) => (
            <tr key={t.id}>
              <td className="px-4 py-3">
                <span className="font-medium text-ink">{t.name}</span>
                <a className="block text-xs text-brand-600 hover:underline" href={`mailto:${t.email}`}>{t.email}</a>
                {t.linkedin_url && <a className="block text-xs text-muted hover:underline" href={t.linkedin_url} target="_blank" rel="noopener noreferrer">Profile</a>}
              </td>
              <td className="px-4 py-3 text-ink-soft">{humanize(t.role)}</td>
              <td className="px-4 py-3 text-ink-soft">{t.years_experience != null ? `${t.years_experience} yrs` : "—"}</td>
              <td className="max-w-xs px-4 py-3 text-xs text-ink-soft">
                {t.expertise}
                {t.message && <span className="mt-1 block text-muted">{t.message}</span>}
              </td>
              <td className="px-4 py-3 text-ink-soft">{formatDate(t.created_at)}</td>
              <td className="px-4 py-3">
                <select className="input w-auto py-1 text-xs" value={t.status} onChange={(e) => setTalentStatus(t, e.target.value as Talent["status"])} aria-label={`Status of ${t.name}`}>
                  {TALENT_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

function MentorForm({ current, services, onSaved, onCancel }: { current?: Mentor; services: Programme[]; onSaved: () => void; onCancel: () => void }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <Card title={current ? `Edit: ${current.name}` : "New mentor"} className="mb-6">
      <form
        className="space-y-4"
        onSubmit={async (ev) => {
          ev.preventDefault();
          const f = new FormData(ev.currentTarget);
          const s = (k: string) => ((f.get(k) as string) ?? "").trim() || null;
          setError(null);
          try {
            await api(current ? `/mentors/${current.id}` : "/mentors", {
              method: current ? "PUT" : "POST",
              body: {
                name: s("name"),
                title: s("title"),
                company: s("company"),
                years_experience: s("years_experience") ? Number(s("years_experience")) : null,
                expertise: (s("expertise") ?? "").split(",").map((x) => x.trim()).filter(Boolean),
                bio: s("bio") ?? "",
                linkedin_url: s("linkedin_url"),
                photo_url: s("photo_url"),
                email: s("email"),
                availability: s("availability"),
                is_public: f.get("is_public") === "on",
                is_active: f.get("is_active") === "on",
                accepting_bookings: f.get("accepting_bookings") === "on",
                payout_pct: Number(s("payout_pct") ?? 60),
                prices: Object.fromEntries(
                  services.filter((svc) => s(`price_${svc.slug}`)).map((svc) => [svc.slug, Number(s(`price_${svc.slug}`))]),
                ),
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
          <Field label="Title"><input name="title" className="input" defaultValue={current?.title ?? ""} placeholder="Senior Software Engineer" /></Field>
          <Field label="Company"><input name="company" className="input" defaultValue={current?.company ?? ""} /></Field>
          <Field label="Years of experience"><input name="years_experience" type="number" min={0} max={60} className="input" defaultValue={current?.years_experience ?? ""} /></Field>
          <Field label="Email (private)"><input name="email" type="email" className="input" defaultValue={current?.email ?? ""} /></Field>
          <Field label="Availability (private)"><input name="availability" className="input" defaultValue={current?.availability ?? ""} placeholder="Tue/Thu evenings" /></Field>
        </div>
        <Field label="Expertise (comma separated)"><input name="expertise" className="input" defaultValue={current?.expertise.join(", ")} /></Field>
        <Field label="Short bio (public)"><textarea name="bio" rows={2} className="input" defaultValue={current?.bio} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="LinkedIn URL"><input name="linkedin_url" className="input" defaultValue={current?.linkedin_url ?? ""} placeholder="https://" /></Field>
          <Field label="Photo URL"><input name="photo_url" className="input" defaultValue={current?.photo_url ?? ""} placeholder="https://" /></Field>
        </div>
        <fieldset className="rounded-xl bg-canvas p-4">
          <legend className="px-1 text-xs font-semibold text-ink">Session prices & mentor share (leave a price empty for the standard price)</legend>
          <div className="grid gap-4 sm:grid-cols-5">
            {services.map((svc) => (
              <Field key={svc.slug} label={`${svc.name} (std ${formatINR(svc.price_inr)})`}>
                <input name={`price_${svc.slug}`} type="number" min={0} max={100000} className="input" defaultValue={current?.prices?.[svc.slug] ?? ""} placeholder={String(svc.price_inr)} />
              </Field>
            ))}
            <Field label="Mentor share (%)" hint="Default 60% to mentor, 40% to ZOTO">
              <input name="payout_pct" type="number" min={0} max={100} required className="input" defaultValue={current?.payout_pct ?? 60} />
            </Field>
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="is_public" defaultChecked={current?.is_public ?? false} className="accent-brand-600" /> List in the app and website (with their permission)</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="accepting_bookings" defaultChecked={current?.accepting_bookings ?? true} className="accent-brand-600" /> Accepting bookings</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={current?.is_active ?? true} className="accent-brand-600" /> Active</label>
        </div>
        <ErrorBox error={error} />
        <div className="flex gap-2">
          <Button type="submit">Save</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
      {current && <AccountForm mentor={current} onSaved={onSaved} />}
    </Card>
  );
}

function AccountForm({ mentor, onSaved }: { mentor: Mentor; onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  return (
    <form
      className="mt-6 space-y-3 border-t border-line pt-5"
      onSubmit={async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const email = String(f.get("login_email") ?? "").trim();
        const password = String(f.get("login_password") ?? "");
        setError(null);
        setDone(null);
        try {
          await api(`/mentors/${mentor.id}/account`, { method: "POST", body: { email, password } });
          setDone(`Saved. Share with ${mentor.name}: ${email} / ${password}. Ask them to change the password in the app.`);
          onSaved();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not save login");
        }
      }}
    >
      <h3 className="text-sm font-semibold text-ink">App login</h3>
      <p className="text-xs text-muted">
        {mentor.account_email ? `Current login: ${mentor.account_email}. Enter a new password to reset it.` : "Create a login so this mentor can accept requests, open times and complete sessions in the app."}
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Login email"><input name="login_email" type="email" required className="input" defaultValue={mentor.account_email ?? mentor.email ?? ""} /></Field>
        <Field label="Temporary password (8+)"><input name="login_password" required minLength={8} className="input" autoComplete="off" /></Field>
        <div className="flex items-end"><Button type="submit" variant="secondary">{mentor.account_email ? "Reset login" : "Create login"}</Button></div>
      </div>
      <ErrorBox error={error} />
      {done && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{done}</p>}
    </form>
  );
}
