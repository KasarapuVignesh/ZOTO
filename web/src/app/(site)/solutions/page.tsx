import type { Metadata } from "next";
import { ButtonLink, CheckList, CtaBand, PageHero, Section } from "@/components/site/Blocks";
import { SEGMENTS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Solutions for Startups, SMBs and Agencies",
  description: "How ZOTO helps startups build MVPs, small businesses digitise operations, and agencies scale delivery.",
};

export default function SolutionsPage() {
  return (
    <>
      <PageHero
        eyebrow="Solutions"
        title="Built around the businesses we serve"
        intro="Different companies need different things from a technology partner. Here is what we typically do for each."
      />
      {SEGMENTS.map((s, i) => (
        <Section key={s.id} id={s.id} className={i % 2 ? "bg-canvas" : ""}>
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">For {s.title.toLowerCase()}</p>
              <h2 className="mt-3 font-display text-3xl font-semibold text-ink md:text-4xl">{s.title}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted">{s.intro}</p>
              <div className="mt-8">
                <ButtonLink href={s.id === "agencies" ? "/hire-developers" : "/contact"}>
                  {s.id === "agencies" ? "Partner with us" : "Book a consultation"}
                </ButtonLink>
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-white p-8">
              <h3 className="font-semibold text-ink">What we help with</h3>
              <div className="mt-5"><CheckList items={s.needs} /></div>
              <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
                <span className="font-semibold text-ink">Typical engagement: </span>{s.offer}
              </p>
            </div>
          </div>
        </Section>
      ))}
      <div className="pt-8"><CtaBand /></div>
    </>
  );
}
