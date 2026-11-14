import type { MetadataRoute } from "next";

// Private development: block all crawlers until the public-launch gate (spec V4 §6).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
