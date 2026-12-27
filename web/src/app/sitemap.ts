import type { MetadataRoute } from "next";
import { getPublic } from "@/lib/api";
import { SITE } from "@/lib/site";
import type { PortfolioItem } from "@/lib/types";

const PAGES = ["", "/services", "/hire-developers", "/solutions", "/portfolio", "/about", "/contact", "/careers", "/privacy", "/programmes", "/programme-terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await getPublic<PortfolioItem[]>("/portfolio", []);
  return [
    ...PAGES.map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: "monthly" as const, priority: p === "" ? 1 : 0.7 })),
    ...items.map((i) => ({ url: `${SITE.url}/portfolio/${i.slug}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
