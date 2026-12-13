export type Film = {
  id: string;
  title: string;
  year: string;
  type: string;
  poster: string;
  back: string;
  overview: string;
  genres: string[];
  rating: number;
};
export type Entry = Film & {
  tier: number;
  note: string;
  sharedBookmarkAt?: string;
};
export const image = (path: string, wide = false) =>
  "https://image.tmdb.org/t/p/" + (wide ? "original" : "w342") + path;
export function score(f: Entry, list: Entry[]) {
  const group = list.filter((x) => x.tier === f.tier);
  return (
    [0, 3.5, 7][f.tier] +
    [3.4, 3.4, 3][f.tier] *
      (1 - (group.findIndex((x) => x.id === f.id) + 0.5) / group.length)
  ).toFixed(1);
}
