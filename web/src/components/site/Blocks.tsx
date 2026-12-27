import Link from "next/link";
import type { PortfolioItem } from "@/lib/types";

export function Section({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-20 py-16 md:py-24 ${className}`}>
      <div className="mx-auto max-w-6xl px-5">{children}</div>
    </section>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">{children}</p>;
}

export function Heading({
  eyebrow,
  title,
  intro,
  center = false,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 font-display text-3xl font-semibold text-ink md:text-4xl">{title}</h2>
      {intro && <p className="mt-4 text-lg leading-relaxed text-muted">{intro}</p>}
    </div>
  );
}

export function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <section className="border-b border-line bg-canvas">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold text-ink md:text-5xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{intro}</p>
      </div>
    </section>
  );
}

export function ButtonLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "light";
}) {
  const styles = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    secondary: "border border-line bg-white text-ink hover:border-ink",
    light: "bg-white text-ink hover:bg-brand-50",
  }[variant];
  return (
    <Link href={href} className={`inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition ${styles}`}>
      {children}
    </Link>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
          <svg className="mt-1 h-4 w-4 flex-none text-accent" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function CtaBand({
  title = "Have a product to build or a team to scale?",
  text = "Tell us what you need. You'll get a reply from an engineer within one business day — with honest advice, even if we're not the right fit.",
  primary = { href: "/contact", label: "Book a free consultation" },
  secondary = { href: "/hire-developers", label: "Build your team" },
}: {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="px-5 pb-20">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-8 py-14 text-center md:px-16">
        <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold text-white md:text-4xl">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-white/70">{text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href={primary.href} variant="light">{primary.label}</ButtonLink>
          <Link href={secondary.href} className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:border-white">
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Every portfolio item says what it is: client work, a ZOTO demo, or a student project. */
export function KindBadge({ kind }: { kind: PortfolioItem["kind"] }) {
  const style = {
    client: "bg-accent/15 text-[#6b4a12]",
    demo: "bg-warn/15 text-[#8a5d00]",
    student: "bg-brand-50 text-brand-700",
  }[kind];
  const label = { client: "Client project", demo: "Demonstration project", student: "Student project" }[kind];
  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${style}`}>{label}</span>
  );
}

export function PortfolioCard({ item }: { item: PortfolioItem }) {
  return (
    <Link
      href={`/portfolio/${item.slug}`}
      className="group flex flex-col rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-100/50"
    >
      <div className="mb-5 aspect-[16/9] overflow-hidden rounded-xl bg-gradient-to-br from-brand-100 via-brand-50 to-white">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full place-items-center font-display text-2xl font-semibold text-brand-600/70">
            {item.title.split(" ").slice(0, 2).join(" ")}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <KindBadge kind={item.kind} />
        {item.industry && <span className="text-xs text-muted">{item.industry}</span>}
      </div>
      <h3 className="mt-3 font-display text-xl font-semibold text-ink group-hover:text-brand-600">{item.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{item.summary}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {item.technologies.slice(0, 5).map((t) => (
          <span key={t} className="rounded-md bg-canvas px-2 py-1 text-xs text-ink-soft">{t}</span>
        ))}
      </div>
    </Link>
  );
}
