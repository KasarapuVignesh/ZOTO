import type { PublicOptions } from "./types";

// Used only when the API can't be reached at render time. Mirrors backend/app/constants.py.
export const FALLBACK_OPTIONS: PublicOptions = {
  services: [
    { value: "software_development", label: "Software development (website, web app, dashboard, API)" },
    { value: "dedicated_team", label: "Dedicated developers / team" },
    { value: "maintenance", label: "Maintenance & ongoing improvements" },
    { value: "not_sure", label: "Not sure yet — need advice" },
  ],
  budget_ranges: [
    "Under ₹1 lakh / $1.5k",
    "₹1–3 lakh / $1.5k–4k",
    "₹3–8 lakh / $4k–10k",
    "₹8–20 lakh / $10k–25k",
    "Above ₹20 lakh / $25k+",
    "Monthly engagement",
    "Not sure yet",
  ],
  timelines: ["ASAP (within 2 weeks)", "Within 1 month", "1–3 months", "3+ months", "Just exploring"],
  roles: ["Frontend developer", "Backend developer", "Full-stack developer", "QA engineer", "UI/UX designer", "Technical lead"],
  countries: [
    "India", "United States", "United Kingdom", "Australia", "Germany", "Netherlands", "France",
    "Ireland", "United Arab Emirates", "Singapore", "Canada", "Other",
  ],
  student_years: ["2nd year", "3rd year", "4th year", "BCA", "MCA", "Recent graduate", "Working / job seeker"],
  student_interests: [
    "Frontend (React)", "Backend (Python / FastAPI)", "Full-stack", "Databases & SQL", "Git & GitHub",
    "Cloud & DevOps", "Data & AI",
  ],
};
