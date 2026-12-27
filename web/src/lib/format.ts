const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export const formatINR = (n: number | null | undefined) => (n == null ? "—" : inr.format(n));

/** ₹4.2L / ₹1.05Cr — how Indian founders read revenue. */
export function formatLakh(n: number | null | undefined): string {
  if (n == null) return "—";
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(0)}k`;
  return `₹${Math.round(n)}`;
}

export function formatMoney(n: number, currency: string): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(n);
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function addDaysISO(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const humanize = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export const STAGES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "meeting_scheduled", label: "Meeting scheduled" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
] as const;

export const ENGAGEMENT_TYPES = [
  { value: "fixed_price", label: "Fixed-price project" },
  { value: "time_materials", label: "Time & materials" },
  { value: "retainer", label: "Maintenance retainer" },
  { value: "dedicated_developer", label: "Dedicated developer" },
  { value: "dedicated_squad", label: "Dedicated squad" },
  { value: "managed_team", label: "Managed dedicated team" },
] as const;

export const RECURRING_TYPES = ["retainer", "dedicated_developer", "dedicated_squad", "managed_team"];

export const SERVICE_SHORT: Record<string, string> = {
  software_development: "Software dev",
  dedicated_team: "Dedicated team",
  maintenance: "Maintenance",
  not_sure: "Not sure",
};

export const CURRENCIES = ["INR", "USD", "GBP", "EUR", "AUD"];

export const STREAM_LABEL: Record<string, string> = {
  projects: "Software development projects",
  dedicated: "Dedicated engineering teams",
  programmes: "Industry Experience Programmes",
};

export const PORTFOLIO_KIND_LABEL: Record<string, string> = {
  client: "Client project",
  demo: "Demonstration project",
  student: "Student project",
};

export const ENROLMENT_STATUSES = [
  { value: "applied", label: "Applied" },
  { value: "confirmed", label: "Confirmed · awaiting fee" },
  { value: "enrolled", label: "Enrolled" },
  { value: "completed", label: "Completed" },
  { value: "dropped", label: "Dropped" },
  { value: "rejected", label: "Rejected" },
  { value: "refunded", label: "Refunded" },
] as const;

export const REVIEW_STATUSES = [
  { value: "not_submitted", label: "Not submitted" },
  { value: "submitted", label: "Submitted" },
  { value: "reviewed", label: "Reviewed" },
] as const;

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner — basics of programming" },
  { value: "intermediate", label: "Intermediate — built small projects" },
  { value: "advanced", label: "Advanced — comfortable with a framework" },
] as const;

export const PROGRAMME_KIND_LABEL: Record<string, string> = {
  training_week: "Programme A · 1 week",
  experience_month: "Programme B · 1 month",
  experience_premium: "Premium · 1 month",
  service: "Single service",
};

export const TALENT_ROLES = [
  { value: "mentor", label: "Mentor (guide students part-time)" },
  { value: "reviewer", label: "Project / code reviewer" },
  { value: "trainer", label: "Trainer (run live sessions)" },
  { value: "developer", label: "Developer (client delivery)" },
] as const;
