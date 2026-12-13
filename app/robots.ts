import type { MetadataRoute } from "next";
import { absolute, indexable } from "./seo";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: indexable ? ["/api/"] : ["/"] },
    sitemap: absolute("/sitemap.xml"),
  };
}
