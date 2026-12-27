import type { Metadata } from "next";
import { PageHero, Section } from "@/components/site/Blocks";
import { Suspense } from "react";
import { ContactSwitcher } from "@/components/site/ContactSwitcher";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { getPublic } from "@/lib/api";
import { FALLBACK_OPTIONS } from "@/lib/options";
import { SITE } from "@/lib/site";
import type { Programme, PublicOptions } from "@/lib/types";

export const metadata: Metadata = {
  title: "Contact & Book a Consultation",
  description: "Tell ZOTO about your project or team needs, or apply for a student Industry Experience Programme.",
};

export default async function ContactPage() {
  const [options, programmes] = await Promise.all([
    getPublic<PublicOptions>("/options", FALLBACK_OPTIONS),
    getPublic<Programme[]>("/programmes", []),
  ]);
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let's talk about what you're building"
        intro="Businesses: share a few details and we'll reply within one business day. Students: apply for a programme and we'll confirm within two working days."
      />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <aside className="space-y-8">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Email</h2>
              <a href={`mailto:${SITE.email}`} className="mt-2 block text-lg font-medium text-brand-600 hover:underline">{SITE.email}</a>
            </div>
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">LinkedIn</h2>
              <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer" className="mt-2 block text-lg font-medium text-brand-600 hover:underline">Follow ZOTO</a>
            </div>
            <div className="rounded-2xl bg-canvas p-6">
              <h2 className="font-semibold text-ink">Businesses — what happens next</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
                <li>An engineer reads your enquiry and replies within one business day.</li>
                <li>We hold a 30-minute discovery call (under NDA if you prefer).</li>
                <li>You receive a written proposal with scope, timeline and price.</li>
              </ol>
            </div>
            <div className="rounded-2xl bg-canvas p-6">
              <h2 className="font-semibold text-ink">Students — what happens next</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted">
                <li>We review your application within two working days.</li>
                <li>We confirm your batch and send payment details by email.</li>
                <li>You receive the joining guide before the first session.</li>
              </ol>
            </div>
          </aside>
          <Suspense fallback={<EnquiryForm options={options} />}>
            <ContactSwitcher options={options} programmes={programmes} />
          </Suspense>
        </div>
      </Section>
    </>
  );
}
