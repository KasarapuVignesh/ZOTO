import type { Metadata } from "next";
import { CheckList, Heading, PageHero, Section } from "@/components/site/Blocks";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { getPublic } from "@/lib/api";
import { ROLES, TEAM_MODELS } from "@/lib/content";
import { FALLBACK_OPTIONS } from "@/lib/options";
import type { PublicOptions } from "@/lib/types";

export const metadata: Metadata = {
  title: "Hire Dedicated Developers — Monthly Engagements",
  description:
    "Hire vetted frontend, backend and full-stack developers, QA engineers, designers and technical leads from ZOTO on a monthly engagement.",
};

const STEPS = [
  { title: "Share your requirements", text: "Stack, seniority, overlap hours and how long you need the team." },
  { title: "Meet matched engineers", text: "We share profiles and you interview the people who would actually join your team." },
  { title: "Start in days", text: "Sign a simple monthly agreement with NDA and IP terms; your engineer joins your tools and stand-ups." },
  { title: "Review every month", text: "Monthly check-ins on output and fit. Scale the team up or down with notice." },
];

export default async function HireDevelopersPage() {
  const options = await getPublic<PublicOptions>("/options", FALLBACK_OPTIONS);
  return (
    <>
      <PageHero
        eyebrow="Dedicated teams"
        title="Add vetted engineers to your team, month by month"
        intro="For startups that need to ship faster and agencies that need a reliable delivery partner. One developer or a managed team, billed monthly, with ZOTO accountable for quality."
      />

      <Section>
        <div className="grid gap-6 md:grid-cols-3">
          {TEAM_MODELS.map((m) => (
            <div key={m.name} className="rounded-2xl border border-line p-7">
              <h2 className="font-display text-xl font-semibold text-ink">{m.name}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{m.text}</p>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-brand-600">{m.bestFor}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section className="bg-canvas">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <Heading eyebrow="How it works" title="From request to working engineer" />
            <ol className="mt-10 space-y-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-600 font-display text-sm font-semibold text-white">{i + 1}</span>
                  <div>
                    <h3 className="font-semibold text-ink">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl bg-white p-8 ring-1 ring-line">
            <h3 className="font-display text-xl font-semibold text-ink">What&apos;s included</h3>
            <div className="mt-6">
              <CheckList
                items={[
                  "Engineers screened for technical and communication skills",
                  "Working-hour overlap agreed upfront for your time zone",
                  "Code reviews and quality checks from a ZOTO technical lead",
                  "NDA, confidentiality and IP assignment in every contract",
                  "Replacement if an engineer isn't the right fit",
                  "One monthly invoice, no recruitment fees",
                ]}
              />
            </div>
            <h3 className="mt-8 text-sm font-semibold text-ink">Roles</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {ROLES.map((r) => <span key={r} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm text-brand-700">{r}</span>)}
            </div>
          </div>
        </div>
      </Section>

      <Section id="request">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.5fr]">
          <Heading
            eyebrow="Request developers"
            title="Tell us who you need"
            intro="We'll reply within one business day with availability and a proposed team. Pricing depends on role, seniority and engagement length."
          />
          <EnquiryForm options={options} defaultService="dedicated_team" />
        </div>
      </Section>
    </>
  );
}
