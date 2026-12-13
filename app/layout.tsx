import "@fontsource-variable/manrope";
import "./style.css";
import { origin, indexable } from "./seo";
export const metadata = {
  metadataBase: origin,
  title: "Reel",
  robots: { index: indexable, follow: indexable },
};
export default function Layout({
  children,
  overlay,
}: {
  children: React.ReactNode;
  overlay: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        {overlay}
      </body>
    </html>
  );
}
