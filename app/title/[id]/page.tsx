import { getTitle } from "../../tmdb";
import Detail from "./detail";
export default async function Title({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const film = await getTitle(id).catch(() => null);
  return film ? (
    <Detail film={film} />
  ) : (
    <main className="wrap titlePage">
      <a href="/">Discover</a>
      <h2>Couldn’t load this title. Try refreshing.</h2>
    </main>
  );
}
