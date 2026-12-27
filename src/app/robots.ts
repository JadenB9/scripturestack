import type { MetadataRoute } from "next";

/** The pages are for everyone. The API only serves the pages, so crawlers can skip it. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/api/" }, sitemap: "https://scripturestack.j4den.com/sitemap.xml" };
}
