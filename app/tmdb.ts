import type { Film } from "./model";
type Item = {
  id: number;
  adult?: boolean;
  media_type?: string;
  title?: string;
  name?: string;
  first_air_date?: string;
  release_date?: string;
  backdrop_path: string;
  poster_path: string;
  overview: string;
  vote_average: number;
  genres?: { name: string }[];
};
function film(x: Item, type = x.media_type): Film {
  return {
    id: type + "-" + x.id,
    title: x.title || x.name || "Untitled",
    year: (x.release_date || x.first_air_date || "").slice(0, 4),
    type: type === "tv" ? "Series" : "Movie",
    poster: x.poster_path,
    back: x.backdrop_path,
    overview: x.overview,
    genres: x.genres?.map((g) => g.name) ?? [],
    rating: x.vote_average || 0,
  };
}
async function get(path: string, q = "") {
  const url = new URL("https://api.themoviedb.org/3/" + path);
  url.searchParams.set("api_key", process.env.TMDB_API_KEY!);
  if (q) url.searchParams.set("query", q);
  const r = await fetch(url, {
    ...(q ? { cache: "no-store" as const } : { next: { revalidate: 3600 } }),
    signal: AbortSignal.timeout(8500),
  });
  if (!r.ok) throw Error("Catalog unavailable");
  return r.json();
}
export async function catalog(type: string, q = "") {
  const data: { results: Item[] } = await get(
    q ? "search/multi" : "trending/" + type + "/week",
    q,
  );
  return data.results
    .filter((x) => !x.adult && ["movie", "tv"].includes(x.media_type || ""))
    .map((x) => film(x));
}
export async function features() {
  const items = await Promise.allSettled(
    ["movie/693134", "tv/95396", "movie/157336", "movie/496243"].map(
      async (path) => film(await get(path), path.split("/")[0]),
    ),
  );
  return items.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}

export async function showsByGenre(id: number) {
  const data: { results: Item[] } = await get(
    "discover/tv?with_genres=" +
      id +
      "&sort_by=popularity.desc&vote_count.gte=25&include_adult=false",
  );
  return data.results
    .filter((x) => !x.adult && x.poster_path)
    .map((x) => film(x, "tv"));
}
export async function curated(ids: number[]) {
  return Promise.all(ids.map(async (id) => film(await get("tv/" + id), "tv")));
}

export async function getTitle(id: string) {
  if (!/^(movie|tv)-[1-9]\d{0,11}$/.test(id)) return null;
  const data: Item = await get(id.replace("-", "/"));
  return data.adult ? null : film(data, id.split("-")[0]);
}
