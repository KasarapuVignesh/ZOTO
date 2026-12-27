// Company details used across the site. Update these once the domain,
// business email and LinkedIn page are live.
export const SITE = {
  name: "ZOTO",
  tagline: "Build • Scale • Innovate",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://zoto.com",
  email: "hello@zoto.com",
  linkedin: "https://www.linkedin.com/company/zoto",
  location: "India · serving clients in India, the US, UK, Europe and Australia",
  description:
    "ZOTO builds websites, web apps, dashboards and APIs, provides dedicated developers and managed engineering teams, and runs mentor-led Industry Experience Programmes for students.",
};

export const NAV = [
  { href: "/services", label: "Software development" },
  { href: "/hire-developers", label: "Dedicated teams" },
  { href: "/programmes", label: "Industry programmes" },
  { href: "/portfolio", label: "Work" },
  { href: "/about", label: "About" },
];
