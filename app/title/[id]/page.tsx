import { getTitle } from "../../tmdb";
import Detail from "./detail";
import { titleSEO, StructuredData } from "../../seo";
import { cache } from "react";
import { notFound } from "next/navigation";
const load = cache((id: string) => getTitle(id).catch(() => undefined));
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const film = await load((await params).id);
  return film
    ? titleSEO(film).metadata
    : { title: "Title unavailable | Reel", robots: { index: false } };
}
export default async function Title({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const film = await load(id);
  if (film === null) notFound();
  return film ? (
    <>
      <StructuredData value={titleSEO(film).schema} />
      <Detail film={film} />
    </>
  ) : (
    <main className="wrap titlePage">
      <a href="/">Discover</a>
      <h2>Couldn’t load this title. Try refreshing.</h2>
    </main>
  );
}
