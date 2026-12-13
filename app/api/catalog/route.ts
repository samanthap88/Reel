import { catalog } from "../../tmdb";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const type = params.get("type") || "all";
  if (!["all", "tv", "movie"].includes(type))
    return new Response(null, { status: 400 });
  try {
    return Response.json(
      await catalog(type, (params.get("q") || "").trim().slice(0, 160)),
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
