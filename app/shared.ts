export function titlePath(p: Post) {
  if (p.title_id) return "/title/" + encodeURIComponent(p.title_id);
  return (
    "/title/lookup?" +
    new URLSearchParams({
      title: p.title,
      year: p.year,
      kind: p.kind,
      poster: p.poster || "",
    })
  );
}
export type Post = {
  title_id?: string;
  id: string;
  author: string;
  created_at: string;
  title: string;
  year: string;
  kind: string;
  poster: string;
  rating: number;
  review: string;
  reel_profiles: { handle: string };
};

export function sharedRankings(posts: Post[], order: string[] | null) {
  const unique = new Map<string, Post>();
  for (const p of posts) {
    const key = p.title_id || titlePath(p);
    if (!unique.has(key)) unique.set(key, p);
  }
  if (order)
    return order.flatMap((id) => (unique.has(id) ? [unique.get(id)!] : []));
  return [...unique.values()].sort((a, b) => b.rating - a.rating);
}
export function profilePath(handle: string) {
  return "/friends/" + encodeURIComponent(handle);
}
