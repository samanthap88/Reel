import type { Metadata } from "next";
import type { Film } from "./model";

const deployment = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const origin = new URL(
  process.env.SITE_URL ||
    (deployment ? "https://" + deployment : "http://localhost:3000"),
);
export const indexable =
  !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) &&
  process.env.VERCEL_ENV !== "preview";
export const absolute = (path: string) => new URL(path, origin).href;

export function publicPage(
  title: string,
  description: string,
  path: string,
  art?: string,
): Metadata {
  const url = absolute(path);
  const images = [{ url: art || absolute("/share"), alt: title }];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      siteName: "Reel",
      type: "website",
      url,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export const homeName = "Reel – Rank Movies & TV Shows With Friends";
export const homeDescription =
  "Discover movies and TV shows, build a watchlist, and rank favorites head to head. See what your friends are watching and compare scores on Reel.";
export function titleSEO(film: Film) {
  const movie = film.type === "Movie";
  const name = film.title + (film.year ? " (" + film.year + ")" : "");
  const path = "/title/" + film.id;
  const art = film.back
    ? "https://image.tmdb.org/t/p/w1280" + film.back
    : film.poster
      ? "https://image.tmdb.org/t/p/w500" + film.poster
      : undefined;
  const title =
    name + " – " + (movie ? "Movie" : "TV Series") + " Rankings | Reel";
  const description =
    "Explore " +
    name +
    " on Reel. " +
    (film.genres.length ? film.genres.join(", ") + ". " : "") +
    "See how friends rated it, add it to your watchlist, or rank it against your favorites.";
  return {
    metadata: publicPage(title, description, path, art),
    schema: {
      "@type": movie ? "Movie" : "TVSeries",
      name: film.title,
      url: absolute(path),
      image: art,
      genre: film.genres,
      description: film.overview || undefined,
      datePublished: film.year || undefined,
    },
  };
}
export function StructuredData({ value }: { value: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...value,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
