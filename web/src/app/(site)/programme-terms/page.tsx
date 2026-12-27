import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, Section } from "@/components/site/Blocks";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Programme Terms, Refund & Certificate Policy",
  description: "Terms for ZOTO Industry Experience Programmes: fees, cancellations and refunds, certificates, conduct and student work.",
};

const UPDATED = "22 December 2026";

export default function ProgrammeTermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Students"
        title="Programme terms, refund & certificate policy"
        intro="Plain-language terms for ZOTO Industry Experience Programmes and single services. Please read them before you apply."
      />
      <Section>
        <div className="mx-auto max-w-3xl space-y-10 text-[15px] leading-relaxed text-ink-soft">
          <p className="text-sm text-muted">Last updated: {UPDATED}</p>

          <Block title="1. What the programmes are — and are not">
            <p>
              ZOTO programmes are paid training and project-experience programmes. You attend live sessions, build a
              project, and receive mentor reviews, resume feedback and interview practice.
            </p>
            <ul>
              <li><strong>They are not a job, an internship or an employment offer.</strong> ZOTO does not promise or guarantee jobs, internships, stipends or placements.</li>
              <li>Student projects are learning projects. <strong>ZOTO never uses student work for commercial client delivery.</strong></li>
            </ul>
          </Block>

          <Block title="2. Applying and paying">
            <ul>
              <li>Applying is free. We review your application and contact you within two working days.</li>
              <li>Your seat is confirmed only when you receive a confirmation email from {SITE.email} and pay the fee shown on the programme page.</li>
              <li>Pay only through the payment link or bank details in that email. You receive a receipt for every payment.</li>
              <li>Fees are in Indian rupees. If GST applies, it is shown before you pay.</li>
            </ul>
          </Block>

          <Block title="3. Cancellations and refunds">
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="bg-canvas text-muted">
                  <tr><th className="px-4 py-3 font-medium">When you cancel</th><th className="px-4 py-3 font-medium">Refund</th></tr>
                </thead>
                <tbody>
                  <tr className="border-t border-line"><td className="px-4 py-3">7 or more days before the batch starts</td><td className="px-4 py-3">100% of the fee</td></tr>
                  <tr className="border-t border-line"><td className="px-4 py-3">Less than 7 days before the start, or before the third live session</td><td className="px-4 py-3">50% of the fee</td></tr>
                  <tr className="border-t border-line"><td className="px-4 py-3">After the third live session</td><td className="px-4 py-3">No refund</td></tr>
                </tbody>
              </table>
            </div>
            <ul>
              <li><strong>One free batch transfer:</strong> before the third session, you may move once to a later batch of the same programme instead of cancelling.</li>
              <li><strong>Single services</strong> (mentoring, project review, resume review, mock interview): full refund if you cancel at least 24 hours before the session or before the review starts; otherwise one free reschedule.</li>
              <li><strong>If ZOTO cancels or postpones a batch,</strong> you choose a full refund or a seat in the next batch.</li>
              <li>Refunds go back to the original payment method within 7 working days of approval.</li>
              <li>To cancel, email {SITE.email} with your application reference (it starts with ZS-).</li>
            </ul>
          </Block>

          <Block title="4. Completion certificate">
            <p>The one-week and one-month programmes include a completion certificate. You receive it when all of these are true:</p>
            <ul>
              <li>the programme fee is fully paid;</li>
              <li>you attended at least 75% of the live sessions;</li>
              <li>you submitted your project (or assessment) and it was reviewed with a score of at least 60 out of 100.</li>
            </ul>
            <p>Each certificate has a unique number (ZOTO-C-…) that employers can verify by emailing us. Single services do not include a certificate.</p>
          </Block>

          <Block title="5. Your work">
            <ul>
              <li>You own the code you write. You may show it in your portfolio and on GitHub.</li>
              <li>ZOTO may feature your project as a labelled &ldquo;student project&rdquo; only with your written consent.</li>
              <li>Submit your own work. Copied or AI-generated work that you cannot explain will not be accepted for the certificate.</li>
            </ul>
          </Block>

          <Block title="6. Conduct">
            <ul>
              <li>Be respectful to mentors and other students. Harassment or abuse leads to removal without refund.</li>
              <li>Session links and materials are for enrolled students only. Do not share or resell them.</li>
              <li>Sessions may be recorded for enrolled students to revise. Recordings are not published.</li>
            </ul>
          </Block>

          <Block title="7. Your data">
            <p>
              We use your application details to run the programme, contact you and issue your certificate. See the{" "}
              <Link href="/privacy" className="text-brand-600 underline">privacy policy</Link>. We never sell your data.
            </p>
          </Block>

          <Block title="8. Questions">
            <p>
              Email <a href={`mailto:${SITE.email}`} className="text-brand-600 underline">{SITE.email}</a>. If you are under 18,
              a parent or guardian must agree to these terms on your behalf.
            </p>
          </Block>
        </div>
      </Section>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}
