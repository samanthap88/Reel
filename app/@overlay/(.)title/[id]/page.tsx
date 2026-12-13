import { getTitle } from "../../../tmdb";
import Overlay from "./overlay";
export default async function TitleOverlay({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Overlay film={await getTitle(id).catch(() => null)} />;
}
