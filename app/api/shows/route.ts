import { genres } from "../../collections";
import { catalog, showsByGenre } from "../../tmdb";
export async function GET(req: Request) {
  const list = new URL(req.url).searchParams.get("list") || "";
  try {
    if (list === "weekly")
      return Response.json((await catalog("tv")).slice(0, 10));
    const genre = Object.entries(genres).find(([name]) => name === list);
    if (genre) return Response.json(await showsByGenre(genre[1]));
    return new Response(null, { status: 400 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
