import Profile from "./profile";
export const metadata = { robots: { index: false, follow: false } };
export default async function FriendPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  return <Profile key={handle} handle={handle} />;
}
