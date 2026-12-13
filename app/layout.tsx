import "@fontsource-variable/manrope";
import "./style.css";
export const metadata = {
  title: "Reel — Movies & series",
  description: "Discover what to watch and rank your favorites.",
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
