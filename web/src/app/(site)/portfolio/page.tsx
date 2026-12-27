import type { Metadata } from "next";
import { CtaBand, Heading, PageHero, PortfolioCard, Section } from "@/components/site/Blocks";
import { getPublic } from "@/lib/api";
import type { PortfolioItem, PortfolioKind } from "@/lib/types";

export const metadata: Metadata = {
  title: "Work & Portfolio",
  description: "Client projects, ZOTO demonstration builds and student programme projects — each clearly labelled.",
};

const GROUPS: { kind: PortfolioKind; title: string; intro: string }[] = [
  { kind: "client", title: "Client projects", intro: "Delivered for paying clients and published with their permission." },
  { kind: "demo", title: "Demonstration projects", intro: "Built by ZOTO to show our approach and code quality. Not client work." },
  {
    kind: "student",
    title: "Student projects",
    intro: "Built by students in our Industry Experience Programmes, reviewed by ZOTO mentors. Learning projects, never client deliverables.",
  },
];

export default async function PortfolioPage() {
  const items = await getPublic<PortfolioItem[]>("/portfolio", []);
  const groups = GROUPS.map((g) => ({ ...g, items: items.filter((i) => i.kind === g.kind) })).filter((g) => g.items.length);
  return (
    <>
      <PageHero
        eyebrow="Work"
        title="Projects, demonstrations and student work"
        intro="Every project says what it is: client work, a ZOTO demonstration, or a student programme project."
      />
      {groups.length ? (
        groups.map((g, i) => (
          <Section key={g.kind} className={i % 2 ? "bg-canvas" : ""}>
            <Heading title={g.title} intro={g.intro} />
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {g.items.map((item) => <PortfolioCard key={item.id} item={item} />)}
            </div>
          </Section>
        ))
      ) : (
        <Section>
          <p className="text-muted">New case studies are on the way. Ask us for a walkthrough of recent work on a consultation call.</p>
        </Section>
      )}
      <CtaBand />
    </>
  );
}
