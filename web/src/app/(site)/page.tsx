import Link from "next/link";
import { ButtonLink, CheckList, CtaBand, Heading, PortfolioCard, Section } from "@/components/site/Blocks";
import { getPublic } from "@/lib/api";
import { PROCESS, PRICING_MODELS, WHY } from "@/lib/content";
import type { PortfolioItem, Testimonial } from "@/lib/types";

export default async function HomePage() {
  const [portfolio, testimonials] = await Promise.all([
    getPublic<PortfolioItem[]>("/portfolio", []),
    getPublic<Testimonial[]>("/testimonials", []),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_80%_-10%,var(--color-brand-100),transparent_60%),radial-gradient(40rem_20rem_at_-10%_110%,#f6e7cc,transparent_60%)]"
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-16 md:pb-28 md:pt-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Build • Scale • Innovate
          </p>
          <h1 className="mt-6 max-w-4xl font-display text-[2.6rem] font-semibold leading-[1.05] text-ink sm:text-5xl md:text-7xl">
            Software that ships.
            <br />
            <span className="text-brand-600">Engineers who grow.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
            ZOTO builds websites, web apps, dashboards and APIs for growing businesses, gives product teams dedicated
            developers on a monthly engagement, and runs mentor-led industry experience programmes for students.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/contact">Hire ZOTO</ButtonLink>
            <ButtonLink href="/hire-developers" variant="secondary">Build your team</ButtonLink>
            <ButtonLink href="/programmes" variant="secondary">Join an industry programme</ButtonLink>
          </div>
          <p className="mt-6 text-sm text-muted">Reply within one business day · NDA on request · You own the code</p>
        </div>
      </section>

      {/* Three verticals */}
      <Section>
        <Heading eyebrow="What we do" title="Three ways to work with ZOTO" />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          <ServiceCard
            href="/services#software"
            tag="Projects"
            title="Software development"
            text="We take your idea or problem and deliver working software: scoped, estimated, built, tested and handed over."
            items={["Websites & customer portals", "Web apps & MVPs", "Dashboards & automation", "APIs, integrations & maintenance"]}
          />
          <ServiceCard
            href="/hire-developers"
            tag="Monthly"
            title="Dedicated development teams"
            text="Add vetted engineers to your team — one developer, a squad, or a fully managed team with a ZOTO technical lead."
            items={["Frontend, backend & full-stack", "QA engineers & UI/UX designers", "Technical leads", "Flexible monthly engagements"]}
            dark
          />
          <ServiceCard
            href="/programmes"
            tag="For students"
            title="Industry Experience Programmes"
            text="Learn how real software teams work: live sessions, a guided project, code reviews and feedback from working engineers."
            items={["1-week training · ₹1,499", "1-month experience · ₹8,499", "Project review & certificate", "Resume review & mock interview"]}
            cta="See programmes & batches →"
          />
        </div>
      </Section>

      {/* Why */}
      <Section className="bg-canvas">
        <Heading
          eyebrow="Why ZOTO"
          title="The accountability of a partner, the flexibility of a contractor"
          intro="We're a focused team. That means you work directly with the people building your product."
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="rounded-2xl border border-line bg-white p-6">
              <h3 className="font-display text-lg font-semibold text-ink">{w.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{w.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Process */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
          <Heading
            eyebrow="How we deliver"
            title="A delivery process you can see"
            intro="Every engagement follows the same steps, so you always know what happens next and what it costs."
          />
          <ol className="grid gap-4 sm:grid-cols-2">
            {PROCESS.map((p, i) => (
              <li key={p.step} className="rounded-2xl border border-line p-5">
                <span className="font-display text-sm font-semibold text-brand-600">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-1 font-semibold text-ink">{p.step}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* Engagement models */}
      <Section className="bg-canvas">
        <Heading eyebrow="Engagement models" title="Pay the way that fits the work" center />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRICING_MODELS.map((m) => (
            <div key={m.name} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <h3 className="font-display text-lg font-semibold text-ink">{m.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{m.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-muted">
          Every proposal is costed for your scope — <Link href="/contact" className="font-medium text-brand-600 underline">ask for an estimate</Link>.
        </p>
      </Section>

      {/* Work */}
      {portfolio.length > 0 && (
        <Section>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Heading eyebrow="Work" title="What we build" />
            <Link href="/portfolio" className="text-sm font-semibold text-brand-600 hover:underline">See all work →</Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {portfolio.slice(0, 3).map((item) => <PortfolioCard key={item.id} item={item} />)}
          </div>
        </Section>
      )}

      {/* Testimonials: only shown once real ones are published. */}
      {testimonials.length > 0 && (
        <Section className="bg-canvas">
          <Heading eyebrow="Clients" title="What clients say" center />
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {testimonials.slice(0, 4).map((t) => (
              <figure key={t.id} className="rounded-2xl bg-white p-8 ring-1 ring-line">
                <blockquote className="text-lg leading-relaxed text-ink">“{t.quote}”</blockquote>
                <figcaption className="mt-5 text-sm text-muted">
                  <span className="font-semibold text-ink">{t.author_name}</span>
                  {t.author_role && `, ${t.author_role}`}
                  {t.company && ` · ${t.company}`}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      <div className="pt-16 md:pt-24">
        <CtaBand />
      </div>
    </>
  );
}

function ServiceCard({
  href,
  tag,
  title,
  text,
  items,
  dark = false,
  cta = "Learn more →",
}: {
  href: string;
  tag: string;
  title: string;
  text: string;
  items: string[];
  dark?: boolean;
  cta?: string;
}) {
  return (
    <Link
      href={href}
      className={`group flex flex-col rounded-3xl p-8 transition md:p-10 ${dark ? "bg-ink text-white" : "border border-line bg-white hover:border-brand-200"}`}
    >
      <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${dark ? "bg-white/10 text-white" : "bg-brand-50 text-brand-700"}`}>{tag}</span>
      <h3 className="mt-5 font-display text-2xl font-semibold md:text-3xl">{title}</h3>
      <p className={`mt-3 leading-relaxed ${dark ? "text-white/70" : "text-muted"}`}>{text}</p>
      <div className={`mt-6 ${dark ? "[&_span]:text-white/90" : ""}`}>
        <CheckList items={items} />
      </div>
      <span className={`mt-8 text-sm font-semibold ${dark ? "text-white" : "text-brand-600"} group-hover:underline`}>{cta}</span>
    </Link>
  );
}
