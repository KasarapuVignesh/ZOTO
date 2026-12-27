export function formatLakh(n: number | null | undefined): string {
  if (n == null) return "—";
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
  if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(0)}k`;
  return `₹${Math.round(n)}`;
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

export const STAGES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "meeting_scheduled", label: "Meeting" },
  { value: "proposal_sent", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
] as const;

export const STAGE_LABEL: Record<string, string> = Object.fromEntries(STAGES.map((s) => [s.value, s.label]));

export const SERVICE_SHORT: Record<string, string> = {
  software_development: "Software development",
  dedicated_team: "Dedicated team",
  maintenance: "Maintenance",
  not_sure: "Not sure",
};

export const formatINR = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const KIND_PILL: Record<string, { text: string; tone: "warn" | "good" | "brand" }> = {
  client: { text: "CLIENT PROJECT", tone: "good" },
  demo: { text: "DEMONSTRATION PROJECT", tone: "warn" },
  student: { text: "STUDENT PROJECT", tone: "brand" },
};

export const PROGRAMME_KIND_LABEL: Record<string, string> = {
  training_week: "Programme A · 1 week",
  experience_month: "Programme B · 1 month",
  experience_premium: "Premium · 1 month",
  service: "Single service",
};

export const SKILL_LEVELS = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatTime(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

export function formatDay(d: Date): string {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Fri, 25 Dec · 6:30 pm" in the phone's own time zone. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "Time to be set";
  const d = new Date(iso);
  return `${formatDay(d)} · ${formatTime(d)}`;
}

export const BOOKING_STATUS: Record<string, { label: string; tone: "brand" | "warn" | "good" | "muted" }> = {
  requested: { label: "Waiting for mentor", tone: "warn" },
  accepted: { label: "Accepted · payment due", tone: "warn" },
  confirmed: { label: "Confirmed", tone: "good" },
  completed: { label: "Completed", tone: "brand" },
  declined: { label: "Declined", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

/** Same statuses, worded for the mentor. */
export const MENTOR_BOOKING_STATUS: Record<string, string> = {
  requested: "New request",
  accepted: "Accepted · awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const STUDENT_YEARS = ["2nd year", "3rd year", "4th year", "BCA", "MCA", "Recent graduate", "Working / job seeker"];
export const STUDENT_INTERESTS = [
  "Frontend (React)", "Backend (Python / FastAPI)", "Full-stack", "Databases & SQL", "Git & GitHub", "Cloud & DevOps", "Data & AI",
];

export const initials = (name: string) =>
  name.replace(/^Demo Mentor:\s*/, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
