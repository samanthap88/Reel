import type { MetadataRoute } from "next";
import { absolute } from "./seo";
import movies from "./imdb-250.json";
import { catalog, featuredPaths } from "./tmdb";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const trending = await catalog("all").catch(() => []);
  const ids = new Set([
    ...movies.map((m) => m.id),
    ...featuredPaths.map((path) => path.replace("/", "-")),
    ...trending.map((f) => f.id),
  ]);
  return [
    { url: absolute("/") },
    ...Array.from(ids, (id) => ({ url: absolute("/title/" + id) })),
  ];
}
