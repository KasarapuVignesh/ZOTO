import Link from "next/link";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Services",
    links: [
      { href: "/services#software", label: "Software development" },
      { href: "/hire-developers", label: "Dedicated developers" },
      { href: "/services#maintenance", label: "Maintenance & support" },
      { href: "/solutions", label: "Solutions by business" },
    ],
  },
  {
    title: "Students",
    links: [
      { href: "/programmes", label: "Industry programmes" },
      { href: "/programmes#apply", label: "Apply for a batch" },
      { href: "/programme-terms", label: "Terms & refund policy" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/portfolio", label: "Work" },
      { href: "/careers", label: "Careers & mentors" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [{ href: "/privacy", label: "Privacy policy" }],
  },
];

export function Footer() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{SITE.tagline}. Software development, dedicated engineering teams and industry experience programmes for students.</p>
          <p className="mt-4 text-sm">
            <a className="text-white hover:underline" href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </p>
          <p className="mt-1 text-sm">
            <a className="hover:text-white" href={SITE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-white">{col.title}</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-5 py-6 text-xs sm:flex-row">
          <span>© {new Date().getFullYear()} ZOTO. All rights reserved.</span>
          <span>{SITE.location}</span>
        </div>
      </div>
    </footer>
  );
}
