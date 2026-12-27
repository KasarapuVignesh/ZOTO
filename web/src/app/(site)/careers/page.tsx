import type { Metadata } from "next";
import { CheckList, Heading, PageHero, Section } from "@/components/site/Blocks";
import { TalentForm } from "@/components/site/TalentForm";
import { getPublic } from "@/lib/api";
import { SITE } from "@/lib/site";
import type { Job } from "@/lib/types";

export const metadata: Metadata = {
  title: "Careers & Mentors",
  description:
    "Work with ZOTO as a developer, QA engineer or designer, or mentor students in our Industry Experience Programmes. All roles are paid, with clear agreements.",
};

export default async function CareersPage() {
  const jobs = await getPublic<Job[]>("/jobs", []);
  return (
    <>
      <PageHero
        eyebrow="Careers & mentors"
        title="Build real products. Help students grow."
        intro="We work with experienced engineers on client projects, and as paid mentors, reviewers and trainers for our student programmes. Every role is paid, with a clear written agreement."
      />
      <Section>
        <Heading title="Open roles" />
        <div className="mt-8">
          {jobs.length ? (
            <div className="space-y-4">
              {jobs.map((j) => (
                <article key={j.id} className="rounded-2xl border border-line p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-ink">{j.title}</h3>
                    <span className="text-sm text-muted">{j.location} · {j.employment_type}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">{j.description}</p>
                  <a
                    href={`mailto:${SITE.email}?subject=${encodeURIComponent(`Application: ${j.title}`)}`}
                    className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline"
                  >
                    Apply by email →
                  </a>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-canvas p-8">
              <h3 className="font-display text-xl font-semibold text-ink">No open roles right now</h3>
              <p className="mt-2 text-muted">
                We&apos;re always glad to hear from experienced React, Python/FastAPI and QA engineers — use the form below.
              </p>
            </div>
          )}
        </div>
      </Section>
      <Section id="mentor" className="bg-canvas">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Heading
              eyebrow="Mentors, reviewers & trainers"
              title="Mentor the next generation of engineers"
              intro="Our Industry Experience Programmes need working engineers who can teach, review code and run mock interviews."
            />
            <div className="mt-8">
              <CheckList
                items={[
                  "3+ years of professional software experience",
                  "Paid per session or per review, under a written mentor agreement",
                  "A few evening or weekend hours a week, fully online",
                  "Mentoring only — you are never asked to deliver client work through students",
                ]}
              />
            </div>
          </div>
          <TalentForm />
        </div>
      </Section>
    </>
  );
}
