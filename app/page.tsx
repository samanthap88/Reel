import Reel from "./reel";
import { features, catalog } from "./tmdb";
import {
  homeName,
  homeDescription,
  publicPage,
  StructuredData,
  absolute,
} from "./seo";
export const metadata = publicPage(homeName, homeDescription, "/");
export const dynamic = "force-dynamic";
export default async function Page() {
  const [picks, initial] = await Promise.all([
    features(),
    catalog("all").catch(() => []),
  ]);
  return (
    <>
      <StructuredData
        value={{
          "@type": "WebSite",
          name: "Reel",
          url: absolute("/"),
          description: homeDescription,
        }}
      />
      <Reel picks={picks} initial={initial} />
    </>
  );
}
