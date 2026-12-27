import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckList, CtaBand, KindBadge, Section } from "@/components/site/Blocks";
import { getPublic } from "@/lib/api";
import type { PortfolioItem } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return getPublic<PortfolioItem | null>(`/portfolio/${encodeURIComponent(slug)}`, null);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const item = await load((await params).slug);
  return item ? { title: item.title, description: item.summary } : { title: "Project not found" };
}

export default async function PortfolioDetail({ params }: Params) {
  const item = await load((await params).slug);
  if (!item) notFound();

  return (
    <>
      <section className="border-b border-line bg-canvas">
        <div className="mx-auto max-w-4xl px-5 py-16">
          <Link href="/portfolio" className="text-sm text-muted hover:text-ink">← All work</Link>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <KindBadge kind={item.kind} />
            {item.industry && <span className="text-sm text-muted">{item.industry}</span>}
          </div>
          <h1 className="mt-4 font-display text-4xl font-semibold text-ink md:text-5xl">{item.title}</h1>
          <p className="mt-4 text-lg text-muted">{item.summary}</p>
        </div>
      </section>
      <Section>
        <div className="mx-auto grid max-w-4xl gap-12 md:grid-cols-[1.6fr_1fr]">
          <div>
            {item.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image_url} alt={`${item.title} screenshot`} className="mb-8 w-full rounded-2xl border border-line" />
            )}
            <div className="whitespace-pre-line text-[17px] leading-relaxed text-ink-soft">{item.description}</div>
            {item.kind === "demo" && (
              <p className="mt-8 rounded-xl bg-warn/10 p-4 text-sm text-[#7a5200]">
                This is a demonstration project built by ZOTO to show our approach. It is not work delivered for a client.
              </p>
            )}
            {item.kind === "student" && (
              <p className="mt-8 rounded-xl bg-brand-50 p-4 text-sm text-brand-700">
                This project was built by a student during a ZOTO Industry Experience Programme, with mentor reviews. It
                is a learning project, not work delivered for a client.
              </p>
            )}
          </div>
          <aside className="space-y-8">
            {item.outcomes.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Outcomes</h2>
                <div className="mt-4"><CheckList items={item.outcomes} /></div>
              </div>
            )}
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Technologies</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.technologies.map((t) => <span key={t} className="rounded-md bg-canvas px-2.5 py-1 text-sm">{t}</span>)}
              </div>
            </div>
            {item.live_url && (
              <a href={item.live_url} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-semibold text-brand-600 hover:underline">
                View live →
              </a>
            )}
          </aside>
        </div>
      </Section>
      <CtaBand title="Want something like this?" />
    </>
  );
}
