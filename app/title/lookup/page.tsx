import { redirect } from "next/navigation";
import { catalog } from "../../tmdb";
export const metadata = { robots: { index: false, follow: false } };
export default async function Lookup({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const { title, kind, year, poster } = await searchParams;
  const rows =
    typeof title === "string" && title
      ? await catalog("all", title.slice(0, 160)).catch(() => [])
      : [];
  const matches = rows.filter(
    (f) => f.type === kind && f.year === year && f.title === title,
  );
  const exact = matches.filter((f) => poster && f.poster === poster);
  const best = exact.length === 1 ? exact : matches;
  if (best.length === 1) redirect("/title/" + best[0].id);
  return (
    <main className="wrap titlePage">
      <a href="/?friends=1">← Friends</a>
      <h2>Choose the matching title</h2>
      <p>This older ranking has no title ID.</p>
      {(matches.length ? matches : rows).map((f) => (
        <p key={f.id}>
          <a href={"/title/" + f.id}>
            {f.title} · {f.type} · {f.year}
          </a>{" "}
          {f.overview}
        </p>
      ))}
      {!rows.length && <p>No match found. Try searching in Discover.</p>}
    </main>
  );
}
