// Marketing copy shared by several pages (and mirrored in the mobile app).

export const SOFTWARE_SERVICES = [
  { title: "Web development", text: "Fast, search-friendly business websites and customer portals." },
  { title: "Frontend development", text: "React and Next.js interfaces that are quick, accessible and easy to extend." },
  { title: "Backend & APIs", text: "Secure APIs, authentication, databases and third-party integrations." },
  { title: "Full-stack web apps", text: "Complete products, from first MVP to version two, built to be maintained." },
  { title: "Dashboards & analytics", text: "One screen for the numbers you check every morning, fed by your real data." },
  { title: "Automation", text: "Replace spreadsheets and manual steps with workflows that run themselves." },
  { title: "Maintenance", text: "Bug fixes, upgrades, monitoring and steady improvements on a monthly plan." },
];

export const ROLES = [
  "Frontend developer",
  "Backend developer",
  "Full-stack developer",
  "QA engineer",
  "UI/UX designer",
  "Technical lead",
];

export const TEAM_MODELS = [
  {
    name: "Individual developer",
    text: "One vetted engineer working in your tools and your stand-ups, full-time on your product.",
    bestFor: "Teams that need extra hands now",
  },
  {
    name: "Development squad",
    text: "2–4 engineers (with QA or design as needed) who own a stream of work together.",
    bestFor: "Agencies and startups with a steady backlog",
  },
  {
    name: "Managed dedicated team",
    text: "A full team led by a ZOTO technical lead, accountable for delivery, quality and reporting.",
    bestFor: "Businesses without in-house engineering management",
  },
];

export const PRICING_MODELS = [
  { name: "Fixed price", text: "For clearly defined scope. You know the cost before we start; payments are tied to milestones." },
  { name: "Time & materials", text: "For evolving products. Pay for the time used, with weekly visibility and a budget cap you control." },
  { name: "Monthly retainer", text: "For maintenance and continuous improvement. A fixed monthly fee and an agreed response time." },
  { name: "Dedicated team", text: "Monthly engagement per developer or team. Scale up or down with notice." },
];

export const PROCESS = [
  { step: "Discovery call", text: "We understand the problem, the users and the constraints, and tell you honestly if we're a fit." },
  { step: "Proposal & estimate", text: "A written scope, timeline, team and price, with assumptions spelled out." },
  { step: "Agreement & kickoff", text: "Contract, NDA and IP terms signed; kickoff meeting; tools and channels set up." },
  { step: "Build in sprints", text: "Work in 1–2 week cycles with a weekly progress update and a live demo at each milestone." },
  { step: "Test & deliver", text: "QA on every feature, your acceptance testing, then a clean handover of code and docs." },
  { step: "Support & grow", text: "Agreed support period, then optional maintenance or a dedicated team to keep building." },
];

export const WHY = [
  { title: "Senior oversight on every engagement", text: "A technical lead reviews architecture, estimates and code quality — not just the developer doing the work." },
  { title: "You see progress every week", text: "Weekly updates and milestone demos. No disappearing for a month and hoping it works." },
  { title: "You own everything", text: "Code, designs and IP transfer to you as agreed in the contract. NDA from the first call." },
  { title: "Clear, honest pricing", text: "Fixed price when scope is clear, time-and-materials when it isn't. Assumptions in writing." },
  { title: "Time-zone overlap", text: "India-based delivery with working-hour overlap for UK, Europe and Australia, and agreed overlap for the US." },
  { title: "Built to be maintained", text: "Typed code, tests where they matter, documentation and a handover you can actually use." },
];

export const TECH = {
  Frontend: ["React", "Next.js", "TypeScript", "Tailwind CSS", "React Native"],
  Backend: ["Python", "FastAPI", "Node.js", "REST APIs", "Authentication"],
  Data: ["PostgreSQL", "Redis", "Analytics dashboards", "ETL & imports"],
  Cloud: ["AWS", "Vercel", "Docker", "CI/CD with GitHub Actions"],
};

export const SEGMENTS = [
  {
    id: "startups",
    title: "Startups",
    intro: "Get your first product into users' hands, then keep shipping.",
    needs: [
      "MVP built in weeks, scoped to what you need to learn first",
      "A technical lead to make sound architecture choices early",
      "Extra engineers when the roadmap outgrows the founding team",
    ],
    offer: "MVP development (fixed price) followed by a dedicated developer or squad.",
  },
  {
    id: "smb",
    title: "Small & medium businesses",
    intro: "Replace manual work and spreadsheets with software built for how you operate.",
    needs: [
      "Custom dashboards that pull your numbers into one place",
      "Workflow and process automation",
      "Customer portals, booking and internal tools",
    ],
    offer: "Fixed-price projects with an optional monthly maintenance retainer.",
  },
  {
    id: "agencies",
    title: "Digital agencies",
    intro: "A reliable delivery partner so you can say yes to more work.",
    needs: [
      "Frontend, backend or full-stack developers on a monthly basis",
      "White-label delivery under your brand, with NDA",
      "Capacity that flexes with your pipeline",
    ],
    offer: "Dedicated developers or a managed squad, billed monthly.",
  },
];
