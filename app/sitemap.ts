import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.appUrl;
  return [{ url: base, changeFrequency: "weekly", priority: 1 }, { url: `${base}/login`, changeFrequency: "yearly", priority: 0.3 }];
}
