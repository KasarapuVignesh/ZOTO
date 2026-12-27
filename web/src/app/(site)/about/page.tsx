import type { Metadata } from "next";
import { CheckList, CtaBand, Heading, PageHero, Section } from "@/components/site/Blocks";

export const metadata: Metadata = {
  title: "About ZOTO",
  description: "ZOTO builds software, provides dedicated engineering teams and runs industry experience programmes for students. Our mission, vision and principles.",
};

const PRINCIPLES = [
  { title: "Honesty over hype", text: "We tell you what something will really take, and say no when we're not the right fit." },
  { title: "Ownership", text: "We treat your product like our own: we flag risks early and fix what we break." },
  { title: "Visible progress", text: "Weekly updates and demos. You should never have to ask where things stand." },
  { title: "Quality is a habit", text: "Reviews, testing and documentation are part of the job, not extras." },
  { title: "Fair to everyone", text: "Every contributor is paid fairly and works under a clear agreement. Client data and IP are protected." },
  { title: "Honest promises to students", text: "Our programmes teach and review real work. We never promise jobs or placements, and student work is never used for client delivery." },
  { title: "Long-term partnerships", text: "We'd rather earn your next project than squeeze this one." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="A technology partner for businesses that want to build"
        intro="ZOTO is a software development and engineering services company. We help businesses build digital products and expand their engineering capacity, and we help students learn how real software teams work."
      />
      <Section>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl bg-ink p-10 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Mission</p>
            <p className="mt-4 font-display text-2xl leading-snug">
              Help businesses turn ideas into working software and scale their engineering teams — and give students practical, mentor-led industry experience.
            </p>
          </div>
          <div className="rounded-3xl bg-brand-50 p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Vision</p>
            <p className="mt-4 font-display text-2xl leading-snug text-ink">
              To become a trusted technology partner for businesses worldwide by delivering reliable software and skilled engineering teams.
            </p>
          </div>
        </div>
      </Section>
      <Section className="bg-canvas">
        <Heading eyebrow="Working principles" title="How we work" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.title} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <h3 className="font-display text-lg font-semibold text-ink">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <Heading
            eyebrow="Team & leadership"
            title="Founder-led, senior-reviewed"
            intro="ZOTO is deliberately lean. The founder leads client relationships and operations; a senior technical lead owns architecture, estimates and code quality on every engagement; and experienced developers, QA engineers and designers join based on what each project needs."
          />
          <div className="rounded-2xl border border-line p-8">
            <CheckList
              items={[
                "Founder — sales, partnerships and operations",
                "Senior technical lead — architecture, estimates and code quality",
                "Developers — frontend, backend and full-stack",
                "QA and design — testing and UI/UX as required",
              ]}
            />
          </div>
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
