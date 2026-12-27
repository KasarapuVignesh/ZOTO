import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, CheckList, Heading, Section } from "@/components/site/Blocks";
import { StudentApplicationForm } from "@/components/site/StudentApplicationForm";
import { getPublic } from "@/lib/api";
import { formatDate, formatINR, PROGRAMME_KIND_LABEL } from "@/lib/format";
import { FALLBACK_OPTIONS } from "@/lib/options";
import { SITE } from "@/lib/site";
import type { Mentor, Programme, PublicOptions } from "@/lib/types";

export const metadata: Metadata = {
  title: "Industry Experience Programmes for Students",
  description:
    "Mentor-led programmes where students learn how real software teams work: live sessions, a full-stack project, code reviews, resume preparation and a mock interview.",
};

const REVIEW_PROCESS = [
  { step: "Kickoff", text: "You get a project brief written like a real client requirement, broken into tickets." },
  { step: "Build in a branch", text: "You work in Git branches and open pull requests, the way professional teams do." },
  { step: "Mentor code review", text: "An industry mentor reviews each pull request with specific, written comments." },
  { step: "Demo & evaluation", text: "You demo the finished project and receive a score and written feedback." },
  { step: "Certificate", text: "Issued when you attend at least 75% of sessions, submit the project and score 60 or more." },
];

const MENTOR_CRITERIA = [
  "Working software engineers with at least 3 years of professional experience",
  "Have shipped production web applications with the technologies they teach",
  "Paid for their time under a written mentor agreement",
  "Review code the way they would on their own team — specific, kind and honest",
];

const FAQ = [
  {
    q: "Is this an internship? Will I get a job?",
    a: "No. This is a paid training and project-experience programme. We don't promise jobs, internships or placements. You leave with a reviewed project, an improved resume and interview practice.",
  },
  {
    q: "Will my project be used for a ZOTO client?",
    a: "Never. Student projects are learning projects. ZOTO never uses student work for commercial client delivery.",
  },
  {
    q: "When do I pay?",
    a: "After you apply, our team confirms your seat and sends payment details from " + SITE.email + ". Please don't pay anyone before that confirmation.",
  },
  {
    q: "What if I can't attend?",
    a: "See the refund and cancellation policy. In short: full refund if you cancel at least 7 days before the batch starts, 50% before the third session, and one free transfer to a later batch.",
  },
  {
    q: "Do I need experience?",
    a: "You should know the basics of one programming language. The one-week training suits beginners; the one-month programme suits students who have built something small before.",
  },
];

export default async function ProgrammesPage() {
  const [programmes, mentors, options] = await Promise.all([
    getPublic<Programme[]>("/programmes", []),
    getPublic<Mentor[]>("/mentors", []),
    getPublic<PublicOptions>("/options", FALLBACK_OPTIONS),
  ]);
  const main = programmes.filter((p) => p.kind !== "service");
  const services = programmes.filter((p) => p.kind === "service");
  const month = programmes.find((p) => p.kind === "experience_month");
  const week = programmes.find((p) => p.kind === "training_week");
  const batches = main.flatMap((p) => p.upcoming_batches.map((b) => ({ ...b, programme: p })));
  batches.sort((a, b) => a.start_date.localeCompare(b.start_date));

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-canvas">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">For students</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold text-ink md:text-5xl">
            Industry Experience Programmes
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Learn how real software teams work. Live sessions with working engineers, a full-stack project built with Git
            and pull requests, mentor code reviews, resume preparation and a mock interview.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#apply">Apply for a batch</ButtonLink>
            <ButtonLink href="#fees" variant="secondary">Fees & upcoming batches</ButtonLink>
          </div>
          <p className="mt-6 max-w-2xl text-sm text-muted">
            Training and project experience — not a job, internship or placement guarantee. Student projects are never used for client work.
          </p>
        </div>
      </section>

      {/* Programmes & fees */}
      <Section id="fees">
        <Heading eyebrow="Programmes & fees" title="Choose your programme" />
        {main.length ? (
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {main.map((p) => {
              const next = p.upcoming_batches[0];
              const featured = p.kind === "experience_month";
              return (
                <article
                  key={p.id}
                  className={`flex flex-col rounded-3xl p-7 ${featured ? "bg-ink text-white" : "border border-line bg-white"}`}
                >
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${featured ? "bg-white/10" : "bg-brand-50 text-brand-700"}`}>
                    {PROGRAMME_KIND_LABEL[p.kind]}
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-semibold">{p.name}</h3>
                  <p className={`mt-1 text-sm ${featured ? "text-white/70" : "text-muted"}`}>{p.duration_label}</p>
                  <p className="mt-5 font-display text-4xl font-semibold">{formatINR(p.price_inr)}</p>
                  <p className={`mt-4 text-sm leading-relaxed ${featured ? "text-white/80" : "text-muted"}`}>{p.summary}</p>
                  <div className={`mt-6 flex-1 ${featured ? "[&_span]:text-white/90" : ""}`}>
                    <CheckList items={p.includes} />
                  </div>
                  <p className={`mt-6 text-sm ${featured ? "text-white/70" : "text-muted"}`}>
                    {next
                      ? `Next batch starts ${formatDate(next.start_date)} · ${next.seats_left} seat${next.seats_left === 1 ? "" : "s"} left`
                      : "Next batch dates announced soon"}
                  </p>
                  <Link
                    href={`/programmes?programme=${p.slug}#apply`}
                    scroll={false}
                    className={`mt-4 inline-flex justify-center rounded-full px-6 py-3 text-sm font-semibold transition ${featured ? "bg-white text-ink hover:bg-brand-50" : "bg-brand-600 text-white hover:bg-brand-700"}`}
                  >
                    Apply
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-8 text-muted">
            Programme details are being updated. Email <a className="text-brand-600 underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> for the latest batch.
          </p>
        )}

        {batches.length > 0 && (
          <div className="mt-14">
            <h3 className="font-display text-xl font-semibold text-ink">Upcoming batches</h3>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-canvas text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Batch</th>
                    <th className="px-4 py-3 font-medium">Dates</th>
                    <th className="px-4 py-3 font-medium">Schedule</th>
                    <th className="px-4 py-3 font-medium">Fee</th>
                    <th className="px-4 py-3 font-medium">Seats left</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => (
                    <tr key={b.id} className="border-t border-line">
                      <td className="px-4 py-3 font-medium text-ink">{b.name}</td>
                      <td className="px-4 py-3">{formatDate(b.start_date)} – {formatDate(b.end_date)}</td>
                      <td className="px-4 py-3 text-muted">{b.schedule ?? "—"}</td>
                      <td className="px-4 py-3">{formatINR(b.programme.price_inr)}</td>
                      <td className="px-4 py-3">{b.seats_left > 0 ? b.seats_left : <span className="text-danger">Full</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>

      {/* Syllabus */}
      {(month || week) && (
        <Section className="bg-canvas">
          <Heading
            eyebrow="Syllabus"
            title="What you'll learn and build"
            intro={month?.technologies.length ? `Technologies: ${month.technologies.join(", ")}.` : undefined}
          />
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            {[month, week].filter((p): p is Programme => !!p && p.syllabus.length > 0).map((p) => (
              <div key={p.id}>
                <h3 className="font-display text-xl font-semibold text-ink">{p.name}</h3>
                <div className="mt-4 space-y-3">
                  {p.syllabus.map((block) => (
                    <details key={block.title} className="group rounded-2xl bg-white p-5 ring-1 ring-line" open={p.kind === "experience_month"}>
                      <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">
                        <span className="mr-2 inline-block text-brand-600 transition group-open:rotate-90">›</span>
                        {block.title}
                      </summary>
                      <ul className="mt-3 list-disc space-y-1 pl-9 text-sm text-muted">
                        {block.items.map((i) => <li key={i}>{i}</li>)}
                      </ul>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Project & review process */}
      <Section>
        <Heading
          eyebrow="Project & review process"
          title="Work the way professional teams work"
          intro="Your project is reviewed by an industry mentor at every step. Certificates are earned, not given."
        />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {REVIEW_PROCESS.map((p, i) => (
            <li key={p.step} className="rounded-2xl border border-line p-5">
              <span className="font-display text-sm font-semibold text-brand-600">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-1 font-semibold text-ink">{p.step}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{p.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Mentors */}
      <Section className="bg-canvas">
        <Heading eyebrow="Mentors" title={mentors.length ? "Learn from working engineers" : "Who mentors you"} />
        {mentors.length ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {mentors.map((m) => (
              <article key={m.id} className="rounded-2xl bg-white p-6 ring-1 ring-line">
                <div className="flex items-center gap-4">
                  {m.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photo_url} alt="" className="h-14 w-14 rounded-full object-cover" />
                  ) : (
                    <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-100 font-display text-lg font-semibold text-brand-700">
                      {m.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold text-ink">{m.name}</h3>
                    <p className="text-sm text-muted">
                      {[m.title, m.company].filter(Boolean).join(" · ")}
                      {m.years_experience != null && ` · ${m.years_experience} yrs`}
                    </p>
                  </div>
                </div>
                {m.bio && <p className="mt-4 text-sm leading-relaxed text-muted">{m.bio}</p>}
                {m.expertise.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {m.expertise.map((e) => <span key={e} className="rounded-md bg-canvas px-2 py-1 text-xs text-ink-soft">{e}</span>)}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-8 max-w-2xl"><CheckList items={MENTOR_CRITERIA} /></div>
        )}
        <p className="mt-8 text-sm text-muted">
          Are you an experienced engineer? <Link href="/careers#mentor" className="font-medium text-brand-600 underline">Become a ZOTO mentor</Link>.
        </p>
      </Section>

      {/* Single services */}
      {services.length > 0 && (
        <Section>
          <Heading eyebrow="Single services" title="Need help with one thing?" />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((s) => (
              <article key={s.id} className="flex flex-col rounded-2xl border border-line p-6">
                <h3 className="font-semibold text-ink">{s.name}</h3>
                <p className="mt-1 text-sm text-muted">{s.duration_label}</p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{s.summary}</p>
                <p className="mt-4 font-display text-2xl font-semibold text-ink">{formatINR(s.price_inr)}</p>
                <Link href={`/programmes?programme=${s.slug}#apply`} scroll={false} className="mt-3 text-sm font-semibold text-brand-600 hover:underline">
                  Request →
                </Link>
              </article>
            ))}
          </div>
        </Section>
      )}

      {/* FAQ */}
      <Section className="bg-canvas">
        <Heading eyebrow="FAQ" title="Before you apply" />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {FAQ.map((f) => (
            <div key={f.q} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">
          Full details: <Link href="/programme-terms" className="font-medium text-brand-600 underline">programme terms, refund and certificate policy</Link>.
        </p>
      </Section>

      {/* Apply */}
      <Section id="apply">
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <Heading eyebrow="Apply" title="Apply for a batch" />
            <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Submit this form — it takes two minutes and there is no payment now.</li>
              <li>We review your application and contact you within two working days.</li>
              <li>Once your seat is confirmed, you receive payment details and the joining guide.</li>
            </ol>
          </div>
          <Suspense>
            <StudentApplicationForm programmes={programmes} options={options} />
          </Suspense>
        </div>
      </Section>
    </>
  );
}
