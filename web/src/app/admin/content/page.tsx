"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Loading, PageTitle } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { PORTFOLIO_KIND_LABEL } from "@/lib/format";
import type { Job, PortfolioItem, Testimonial } from "@/lib/types";

type Tab = "portfolio" | "testimonials" | "jobs";

export default function ContentPage() {
  const [tab, setTab] = useState<Tab>("portfolio");
  return (
    <>
      <PageTitle title="Website content" sub="What visitors see on the website and in the app. Changes go live within 5 minutes." />
      <div className="mb-6 flex gap-2">
        {(["portfolio", "testimonials", "jobs"] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${tab === t ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === "portfolio" && <Portfolio />}
      {tab === "testimonials" && <Testimonials />}
      {tab === "jobs" && <Jobs />}
    </>
  );
}

/** Generic list + editor for a content collection. */
function useCollection<T extends { id: number }>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    api<T[]>(path).then(setItems).catch((e) => setError(e.message));
  }, [path]);
  useEffect(load, [load]);

  async function save(id: number | null, body: unknown) {
    setError(null);
    try {
      await api(id ? `${path}/${id}` : path, { method: id ? "PUT" : "POST", body });
      load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
      return false;
    }
  }
  async function remove(id: number) {
    if (!confirm("Delete this item?")) return;
    await api(`${path}/${id}`, { method: "DELETE" });
    load();
  }
  return { items, error, save, remove };
}

const list = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

function Portfolio() {
  const { items, error, save, remove } = useCollection<PortfolioItem>("/content/portfolio");
  const [editing, setEditing] = useState<PortfolioItem | "new" | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const ok = await save(editing && editing !== "new" ? editing.id : null, {
      slug: s("slug"),
      title: s("title"),
      summary: s("summary"),
      description: s("description"),
      industry: s("industry") || null,
      technologies: list(s("technologies")),
      outcomes: list(s("outcomes")),
      image_url: s("image_url") || null,
      live_url: s("live_url") || null,
      kind: s("kind") || "demo",
      is_published: f.get("is_published") === "on",
      sort_order: Number(s("sort_order") || 0),
    });
    if (ok) setEditing(null);
  }

  const cur = editing && editing !== "new" ? editing : null;
  return (
    <>
      <ErrorBox error={error} />
      {editing ? (
        <Card title={cur ? `Edit: ${cur.title}` : "New portfolio item"}>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" key={cur?.id ?? "new"}>
            <Field label="Title *"><input name="title" required className="input" defaultValue={cur?.title} /></Field>
            <Field label="URL slug *" hint="lowercase-with-dashes"><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className="input" defaultValue={cur?.slug} /></Field>
            <div className="md:col-span-2"><Field label="Summary *"><input name="summary" required maxLength={400} className="input" defaultValue={cur?.summary} /></Field></div>
            <div className="md:col-span-2"><Field label="Description"><textarea name="description" rows={5} className="input" defaultValue={cur?.description} /></Field></div>
            <Field label="Industry"><input name="industry" className="input" defaultValue={cur?.industry ?? ""} /></Field>
            <Field label="Technologies" hint="Comma separated"><input name="technologies" className="input" defaultValue={cur?.technologies.join(", ")} /></Field>
            <div className="md:col-span-2"><Field label="Outcomes" hint="One per line"><textarea name="outcomes" rows={3} className="input" defaultValue={cur?.outcomes.join("\n")} /></Field></div>
            <Field label="Screenshot URL"><input name="image_url" type="url" className="input" defaultValue={cur?.image_url ?? ""} /></Field>
            <Field label="Live URL"><input name="live_url" type="url" className="input" defaultValue={cur?.live_url ?? ""} /></Field>
            <Field label="Sort order"><input name="sort_order" type="number" className="input" defaultValue={cur?.sort_order ?? 0} /></Field>
            <Field label="What is this? *">
              <select name="kind" className="input" defaultValue={cur?.kind ?? "demo"}>
                {Object.entries(PORTFOLIO_KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </Field>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="is_published" defaultChecked={cur?.is_published ?? false} className="accent-brand-600" /> Published</label>
            </div>
            <p className="text-xs text-muted md:col-span-2">Only publish genuine work. “Client project” needs the client&apos;s written permission; “Student project” needs the student&apos;s consent. Anything else is a demonstration project.</p>
            <div className="flex gap-2 md:col-span-2"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
          </form>
        </Card>
      ) : (
        <>
          <Button className="mb-4" onClick={() => setEditing("new")}>+ Portfolio item</Button>
          {!items ? <Loading /> : items.length === 0 ? <Empty>No portfolio items.</Empty> : (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((p) => (
                <Card key={p.id}>
                  <div className="flex flex-wrap gap-2">
                    <Badge value={p.is_published ? "active" : "draft"} label={p.is_published ? "Published" : "Hidden"} />
                    <Badge value={p.kind === "client" ? "won" : "proposed"} label={PORTFOLIO_KIND_LABEL[p.kind]} />
                  </div>
                  <h3 className="mt-2 font-semibold text-ink">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted">{p.summary}</p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="secondary" onClick={() => setEditing(p)}>Edit</Button>
                    <Button variant="ghost" onClick={() => remove(p.id)}>Delete</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

function Testimonials() {
  const { items, error, save, remove } = useCollection<Testimonial>("/content/testimonials");
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);
  const cur = editing && editing !== "new" ? editing : null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const ok = await save(cur?.id ?? null, {
      author_name: s("author_name"),
      author_role: s("author_role") || null,
      company: s("company") || null,
      quote: s("quote"),
      is_published: f.get("is_published") === "on",
    });
    if (ok) setEditing(null);
  }

  return (
    <>
      <ErrorBox error={error} />
      {editing ? (
        <Card title={cur ? "Edit testimonial" : "New testimonial"}>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-3" key={cur?.id ?? "new"}>
            <Field label="Name *"><input name="author_name" required className="input" defaultValue={cur?.author_name} /></Field>
            <Field label="Role"><input name="author_role" className="input" defaultValue={cur?.author_role ?? ""} /></Field>
            <Field label="Company"><input name="company" className="input" defaultValue={cur?.company ?? ""} /></Field>
            <div className="md:col-span-3"><Field label="Quote *"><textarea name="quote" required rows={3} className="input" defaultValue={cur?.quote} /></Field></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={cur?.is_published} className="accent-brand-600" /> Published (client has approved the wording)</label>
            <div className="flex gap-2 md:col-span-3"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
          </form>
        </Card>
      ) : (
        <>
          <Button className="mb-4" onClick={() => setEditing("new")}>+ Testimonial</Button>
          {!items ? <Loading /> : items.length === 0 ? <Empty>No testimonials yet. Ask every happy client for one after delivery.</Empty> : (
            <div className="space-y-3">
              {items.map((t) => (
                <Card key={t.id}>
                  <p className="text-sm text-ink">“{t.quote}”</p>
                  <p className="mt-2 text-xs text-muted">{t.author_name}{t.company && ` · ${t.company}`} · {t.is_published ? "Published" : "Hidden"}</p>
                  <div className="mt-3 flex gap-2"><Button variant="secondary" onClick={() => setEditing(t)}>Edit</Button><Button variant="ghost" onClick={() => remove(t.id)}>Delete</Button></div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

function Jobs() {
  const { items, error, save, remove } = useCollection<Job>("/content/jobs");
  const [editing, setEditing] = useState<Job | "new" | null>(null);
  const cur = editing && editing !== "new" ? editing : null;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const ok = await save(cur?.id ?? null, {
      title: s("title"),
      location: s("location"),
      employment_type: s("employment_type"),
      description: s("description"),
      is_open: f.get("is_open") === "on",
    });
    if (ok) setEditing(null);
  }

  return (
    <>
      <ErrorBox error={error} />
      {editing ? (
        <Card title={cur ? "Edit job" : "New job"}>
          <form onSubmit={submit} className="grid gap-4 md:grid-cols-3" key={cur?.id ?? "new"}>
            <Field label="Title *"><input name="title" required className="input" defaultValue={cur?.title} /></Field>
            <Field label="Location"><input name="location" className="input" defaultValue={cur?.location ?? "Remote (India)"} /></Field>
            <Field label="Type"><input name="employment_type" className="input" defaultValue={cur?.employment_type ?? "Contract"} /></Field>
            <div className="md:col-span-3"><Field label="Description *"><textarea name="description" required rows={5} className="input" defaultValue={cur?.description} /></Field></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_open" defaultChecked={cur?.is_open ?? true} className="accent-brand-600" /> Open</label>
            <div className="flex gap-2 md:col-span-3"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
          </form>
        </Card>
      ) : (
        <>
          <Button className="mb-4" onClick={() => setEditing("new")}>+ Job opening</Button>
          {!items ? <Loading /> : items.length === 0 ? <Empty>No job openings. The careers page shows a general “send your profile” message.</Empty> : (
            <div className="space-y-3">
              {items.map((j) => (
                <Card key={j.id}>
                  <h3 className="font-semibold text-ink">{j.title}</h3>
                  <p className="text-xs text-muted">{j.location} · {j.employment_type} · {j.is_open ? "Open" : "Closed"}</p>
                  <div className="mt-3 flex gap-2"><Button variant="secondary" onClick={() => setEditing(j)}>Edit</Button><Button variant="ghost" onClick={() => remove(j.id)}>Delete</Button></div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
