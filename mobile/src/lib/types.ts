// Mirrors backend/app/schemas.py

export type Option = { value: string; label: string };

export type PublicOptions = {
  services: Option[];
  budget_ranges: string[];
  timelines: string[];
  roles: string[];
  countries: string[];
  student_years: string[];
  student_interests: string[];
};

export type PortfolioKind = "client" | "demo" | "student";

export type PortfolioItem = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  industry: string | null;
  technologies: string[];
  outcomes: string[];
  image_url: string | null;
  live_url: string | null;
  kind: PortfolioKind;
  is_published: boolean;
  sort_order: number;
};

export type Testimonial = {
  id: number;
  author_name: string;
  author_role: string | null;
  company: string | null;
  quote: string;
  is_published: boolean;
};

export type Job = {
  id: number;
  title: string;
  location: string;
  employment_type: string;
  description: string;
  is_open: boolean;
};

export type Role = "admin" | "sales" | "delivery" | "student" | "mentor";
export type User = { id: number; email: string; full_name: string; role: Role; is_active: boolean; phone?: string | null };
export const isStaff = (u: User | null | undefined) => !!u && ["admin", "sales", "delivery"].includes(u.role);

export type LeadStage =
  | "new"
  | "contacted"
  | "meeting_scheduled"
  | "proposal_sent"
  | "negotiation"
  | "won"
  | "lost";

export type Activity = {
  id: number;
  kind: string;
  body: string;
  from_stage: string | null;
  to_stage: string | null;
  created_at: string;
  created_by_name: string | null;
};

export type Lead = {
  id: number;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  country: string | null;
  service: string;
  roles_needed: string[];
  team_size: number | null;
  project_description: string;
  budget_range: string | null;
  timeline: string | null;
  wants_consultation: boolean;
  preferred_meeting_time: string | null;
  source: string;
  utm_source: string | null;
  utm_campaign: string | null;
  stage: LeadStage;
  estimated_value_inr: number | null;
  follow_up_date: string | null;
  lost_reason: string | null;
  owner_id: number | null;
  client_id: number | null;
  created_at: string;
  updated_at: string;
  activities?: Activity[];
};

export type Client = {
  id: number;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  billing_currency: string;
  notes: string | null;
  created_at: string;
};

export type Engagement = {
  id: number;
  client_id: number;
  client_name: string;
  title: string;
  type: string;
  status: string;
  description: string | null;
  contract_value_inr: number | null;
  monthly_value_inr: number | null;
  monthly_cost_inr: number | null;
  start_date: string | null;
  end_date: string | null;
};

export type Payment = { id: number; amount: number; paid_date: string; method: string | null; reference: string | null };

export type Invoice = {
  id: number;
  number: string;
  client_id: number;
  client_name: string;
  engagement_id: number | null;
  issue_date: string;
  due_date: string;
  currency: string;
  fx_rate_to_inr: number;
  amount: number;
  amount_paid: number;
  amount_inr: number;
  paid_inr: number;
  balance: number;
  paid_date: string | null;
  status: "draft" | "sent" | "paid" | "void";
  is_overdue: boolean;
  description: string | null;
  payments: Payment[];
};

export type Dashboard = {
  year: number;
  target_total: number;
  invoiced: number;
  collected: number;
  outstanding: number;
  overdue: number;
  progress_pct: number;
  expected_pct_by_today: number;
  required_monthly_run_rate: number;
  mrr: number;
  mrr_gross_margin: number | null;
  streams: { stream: string; target: number; invoiced: number; collected: number }[];
  months: { month: number; invoiced: number; collected: number; cumulative_invoiced: number; cumulative_target: number }[];
  pipeline_by_stage: Record<LeadStage, number>;
  pipeline_value: number;
  weighted_pipeline_value: number;
  win_rate: number | null;
  funnel_this_month: { leads: number; meetings: number; proposals: number; won: number; targets: Record<string, number> };
  follow_ups_due: number;
  active_clients: number;
  new_leads_unanswered: number;
  students: StudentKpis;
  mentorship: MentorshipKpis;
};

export type StudentKpis = {
  applications_this_month: number;
  paid_enrolments_this_month: number;
  targets: Record<string, number>;
  awaiting_review: number;
  awaiting_payment: number;
  active_students: number;
  completion_rate: number | null;
  avg_feedback: number | null;
  next_batch: { id: number; name: string; programme: string; start_date: string; seats_taken: number; capacity: number } | null;
};

// ---------- Industry Experience Programmes ----------

export type ProgrammeKind = "training_week" | "experience_month" | "experience_premium" | "service";

export type SyllabusBlock = { title: string; items: string[] };

export type BatchPublic = {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  schedule: string | null;
  status: string;
  seats_left: number;
};

export type Programme = {
  id: number;
  slug: string;
  name: string;
  kind: ProgrammeKind;
  track: string;
  price_inr: number;
  duration_label: string;
  summary: string;
  description: string;
  syllabus: SyllabusBlock[];
  technologies: string[];
  includes: string[];
  sort_order: number;
  upcoming_batches: BatchPublic[];
  // admin only
  payment_link?: string | null;
  is_active?: boolean;
};

export type Batch = {
  id: number;
  programme_id: number;
  programme_name: string;
  name: string;
  start_date: string;
  end_date: string;
  capacity: number;
  total_sessions: number;
  schedule: string | null;
  session_link: string | null;
  status: "open" | "running" | "completed" | "cancelled";
  seats_taken: number;
  paid_count: number;
  collected_inr: number;
};

export type Mentor = {
  id: number;
  name: string;
  title: string | null;
  company: string | null;
  years_experience: number | null;
  expertise: string[];
  bio: string;
  linkedin_url: string | null;
  photo_url: string | null;
  // admin only
  email?: string | null;
  availability?: string | null;
  is_public?: boolean;
  is_active?: boolean;
};

export type StudentPayment = {
  id: number;
  kind: "payment" | "refund";
  amount_inr: number;
  paid_date: string;
  method: string | null;
  reference: string | null;
};

export type EnrolmentStatus = "applied" | "confirmed" | "enrolled" | "completed" | "dropped" | "rejected" | "refunded";

export type Enrolment = {
  id: number;
  name: string;
  email: string;
  phone: string;
  college: string;
  course: string;
  year_of_study: string;
  interests: string[];
  skill_level: string;
  github_url: string | null;
  linkedin_url: string | null;
  motivation: string | null;
  source: string;
  programme_id: number;
  programme_name: string;
  batch_id: number | null;
  batch_name: string | null;
  status: EnrolmentStatus;
  fee_inr: number;
  amount_paid_inr: number;
  balance_inr: number;
  payment_status: "pending" | "partial" | "paid" | "refunded";
  sessions_attended: number;
  attendance_pct: number | null;
  mentor_id: number | null;
  mentor_name: string | null;
  project_title: string | null;
  project_url: string | null;
  review_status: "not_submitted" | "submitted" | "reviewed";
  review_score: number | null;
  review_feedback: string | null;
  resume_reviewed: boolean;
  mock_interview_done: boolean;
  certificate_no: string | null;
  certificate_issued_on: string | null;
  certificate_eligible: boolean;
  certificate_gaps: string[];
  feedback_rating: number | null;
  feedback_text: string | null;
  notes: string | null;
  created_at: string;
  payments: StudentPayment[];
};

export type Talent = {
  id: number;
  role: "mentor" | "developer" | "trainer" | "reviewer";
  name: string;
  email: string;
  phone: string | null;
  linkedin_url: string | null;
  years_experience: number | null;
  expertise: string;
  message: string | null;
  status: "new" | "contacted" | "onboarded" | "declined";
  created_at: string;
};


// ---------- Mentorship (student & mentor app) ----------

export type MentorCard = {
  id: number;
  name: string;
  title: string | null;
  company: string | null;
  years_experience: number | null;
  expertise: string[];
  bio: string;
  linkedin_url: string | null;
  photo_url: string | null;
  accepting_bookings: boolean;
  from_price_inr: number | null;
  sessions_completed: number;
  rating: number | null;
  ratings_count: number;
  next_slot: string | null;
};

export type ServicePrice = { slug: string; name: string; summary: string; duration_label: string; price_inr: number };
export type Slot = { id: number; starts_at: string; duration_min: number; is_booked: boolean };

export type MentorDetail = MentorCard & {
  services: ServicePrice[];
  open_slots: Slot[];
  reviews: { rating: number; text: string | null; date: string }[];
};

/** Mentor as the founder (and the mentor themself) sees it. */
export type MentorAdmin = MentorCard & {
  email: string | null;
  availability: string | null;
  is_public: boolean;
  is_active: boolean;
  prices: Record<string, number>;
  payout_pct: number;
  account_email: string | null;
};

export type StudentProfile = {
  college: string;
  course: string;
  year_of_study: string;
  interests: string[];
  skill_level: string;
  github_url: string | null;
  linkedin_url: string | null;
  goals: string | null;
};

export type AppProfile = { user: User; student: StudentProfile | null; mentor: MentorAdmin | null };

export type BookingStatus = "requested" | "accepted" | "confirmed" | "completed" | "declined" | "cancelled";

export type Booking = {
  id: number;
  code: string;
  status: BookingStatus;
  service_slug: string;
  service_name: string;
  mentor: { id: number | null; name: string; title: string | null; company: string | null; photo_url: string | null };
  student: {
    id: number | null;
    name: string;
    college: string | null;
    course: string | null;
    year_of_study: string | null;
    skill_level: string | null;
    interests: string[];
    github_url: string | null;
    linkedin_url: string | null;
    goals: string | null;
    email: string | null;
    phone: string | null;
  };
  topic: string;
  details: string | null;
  preferred_time: string | null;
  scheduled_at: string | null;
  duration_min: number;
  meeting_link: string | null;
  decline_reason: string | null;
  fee_inr: number;
  payment_status: "unpaid" | "paid" | "refunded";
  amount_paid_inr: number;
  payment_link: string | null;
  mentor_notes: string | null;
  student_rating: number | null;
  student_feedback: string | null;
  created_at: string;
  mentor_payout_inr?: number | null;
  payout_status?: "pending" | "paid" | null;
  payout_paid_on?: string | null;
  paid_on?: string | null;
  payment_ref?: string | null;
  refunded_inr?: number | null;
  admin_notes?: string | null;
};

export type MentorSummary = {
  pending_requests: number;
  upcoming_sessions: number;
  completed_sessions: number;
  earnings_pending_inr: number;
  earnings_paid_inr: number;
  rating: number | null;
  ratings_count: number;
};

export type MyEnrolment = {
  id: number;
  programme_name: string;
  batch_name: string | null;
  batch_start: string | null;
  status: string;
  payment_status: string;
  attendance_pct: number | null;
  review_status: string;
  review_score: number | null;
  certificate_no: string | null;
};

export type MentorshipKpis = {
  requests_this_month: number;
  completed_this_month: number;
  target_sessions: number;
  awaiting_mentor: number;
  awaiting_payment: number;
  upcoming: number;
  revenue_this_month: number;
  payouts_due: number;
  students_registered: number;
  mentors_bookable: number;
};
