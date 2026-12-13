import { chapters, genres } from "../../collections";
import { catalog, curated, showsByGenre } from "../../tmdb";
export async function GET(req: Request) {
  const list = new URL(req.url).searchParams.get("list") || "";
  try {
    const chapter = chapters.find((c) => c.name === list);
    if (chapter) return Response.json(await curated(chapter.ids));
    if (list === "weekly")
      return Response.json((await catalog("tv")).slice(0, 10));
    const genre = Object.entries(genres).find(([name]) => name === list);
    if (genre) return Response.json(await showsByGenre(genre[1]));
    return new Response(null, { status: 400 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
