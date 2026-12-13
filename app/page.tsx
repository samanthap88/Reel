import Reel from "./reel";
import { features, catalog } from "./tmdb";
export const dynamic = "force-dynamic";
export default async function Page() {
  const [picks, initial] = await Promise.all([
    features(),
    catalog("all").catch(() => []),
  ]);
  return <Reel picks={picks} initial={initial} />;
}
