import NextLink from "next/link";
export default function TitleLink({
  href,
  ...props
}: React.ComponentPropsWithoutRef<"a"> & { href: string }) {
  return href.startsWith("/title/lookup") ? (
    <a href={href} {...props} />
  ) : (
    <NextLink scroll={false} prefetch={false} href={href} {...props} />
  );
}
