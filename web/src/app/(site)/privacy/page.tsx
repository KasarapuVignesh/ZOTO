import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How ZOTO collects, uses and protects personal data submitted through our website and mobile app.",
};

const UPDATED = "22 December 2026";

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16 text-[15px] leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="font-display text-4xl font-semibold text-ink">Privacy Policy</h1>
      <p className="text-sm text-muted">Last updated: {UPDATED}</p>

      <p>
        This policy explains how ZOTO (&quot;we&quot;, &quot;us&quot;) handles personal data collected through our website and
        the ZOTO mobile app. Questions: <a className="text-brand-600 underline" href={`mailto:${SITE.email}`}>{SITE.email}</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Details you submit in an enquiry: name, company, business email, phone (optional), country, the service you need, project description, budget, timeline and preferred meeting times.</li>
        <li>Details you submit when applying for an Industry Experience Programme: name, email, phone, college, course, year of study, technical interests, skill level, and optional GitHub/LinkedIn links. If you enrol, we also record payments, attendance, your project link, mentor reviews and your certificate number.</li>
        <li>Details you submit through the careers or mentor interest form: name, email, phone, LinkedIn, experience and expertise.</li>
        <li>Campaign information in the page address (such as utm_source) so we know which channels work.</li>
        <li>Basic technical data our servers log automatically, such as IP address and request time, used for security and abuse prevention.</li>
        <li>For ZOTO staff using the admin features of the app: account email and name.</li>
      </ul>
      <p>We never share student data with employers or colleges without the student&apos;s consent. We do not use advertising trackers, sell personal data, or collect location, contacts, photos or device identifiers in the mobile app.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To reply to your enquiry, schedule a consultation and prepare a proposal.</li>
        <li>To review student applications, run programme batches, track attendance and reviews, and issue and verify completion certificates.</li>
        <li>To manage our client relationship and contracts if you become a client.</li>
        <li>To protect our services from spam and misuse.</li>
      </ul>
      <p>Our legal basis is your request to be contacted and our legitimate interest in responding to business enquiries.</p>

      <h2>Sharing</h2>
      <p>
        We share data only with service providers that host or operate our systems (for example cloud hosting and email
        providers), under confidentiality obligations, or where required by law.
      </p>

      <h2>Retention</h2>
      <p>
        Enquiries that do not become projects are deleted or anonymised within 24 months. Student applications that do not
        lead to enrolment are deleted within 12 months; for enrolled students we keep the certificate record (name,
        programme, certificate number, date) so that certificates can be verified, and delete other programme data after
        3 years. Client records are kept for as
        long as required for contracts, accounting and tax obligations.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (including under India&apos;s Digital Personal Data Protection Act, 2023, and the UK/EU
        GDPR), you can ask to access, correct or delete your personal data, or withdraw consent. Email us and we will respond
        within 30 days.
      </p>

      <h2>Security</h2>
      <p>Data is transmitted over HTTPS, stored in access-controlled databases, and only authorised ZOTO staff can view enquiries.</p>

      <h2>Changes</h2>
      <p>We will update this page if our practices change and revise the date above.</p>
    </article>
  );
}
