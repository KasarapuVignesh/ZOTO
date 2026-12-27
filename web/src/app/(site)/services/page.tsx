import type { Metadata } from "next";
import { ButtonLink, CheckList, CtaBand, Heading, PageHero, Section } from "@/components/site/Blocks";
import { PROCESS, ROLES, SOFTWARE_SERVICES, TEAM_MODELS, TECH } from "@/lib/content";

export const metadata: Metadata = {
  title: "Services — Software Development & Dedicated Teams",
  description:
    "Web, frontend, backend and full-stack development, dashboards, automation and maintenance — plus dedicated developers and managed teams.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Software development and dedicated engineering teams"
        intro="Bring us a project with a clear outcome, or add engineers to the team you already have. Either way you get senior oversight, weekly visibility and code you own."
      />

      <Section id="software">
        <Heading
          eyebrow="Service 1"
          title="Software development"
          intro="From a business website to a complete web application. We scope it, estimate it, build it and hand it over properly."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SOFTWARE_SERVICES.map((s) => (
            <div key={s.title} id={s.title === "Maintenance" ? "maintenance" : undefined} className="scroll-mt-24 rounded-2xl border border-line p-6">
              <h3 className="font-display text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8"><ButtonLink href="/contact">Discuss your project</ButtonLink></div>
      </Section>

      <Section id="teams" className="bg-canvas">
        <Heading
          eyebrow="Service 2"
          title="Dedicated development teams"
          intro="Engineers who join your workflow on a monthly engagement. ZOTO stays responsible for communication, delivery coordination and quality, as agreed in each engagement."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TEAM_MODELS.map((m) => (
            <div key={m.name} className="flex flex-col rounded-2xl bg-white p-7 ring-1 ring-line">
              <h3 className="font-display text-xl font-semibold text-ink">{m.name}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{m.text}</p>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-brand-600">Best for: {m.bestFor}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-2xl bg-white p-7 ring-1 ring-line">
          <h3 className="font-semibold text-ink">Roles available</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {ROLES.map((r) => <span key={r} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm text-brand-700">{r}</span>)}
          </div>
        </div>
        <div className="mt-8"><ButtonLink href="/hire-developers">Hire developers</ButtonLink></div>
      </Section>

      <Section id="technology">
        <Heading eyebrow="Technology" title="A modern, proven stack" intro="We use mainstream technologies that are easy to hire for and maintain — so you're never locked in to us." />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(TECH).map(([group, items]) => (
            <div key={group} className="rounded-2xl border border-line p-6">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{group}</h3>
              <div className="mt-4"><CheckList items={items} /></div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="process" className="bg-canvas">
        <Heading eyebrow="Delivery process" title="How every engagement runs" />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {PROCESS.map((p, i) => (
            <li key={p.step} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <span className="font-display text-sm font-semibold text-brand-600">Step {i + 1}</span>
              <h3 className="mt-1 font-semibold text-ink">{p.step}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="pt-16"><CtaBand /></div>
    </>
  );
}
