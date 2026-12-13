import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 86,
        backgroundImage: "linear-gradient(125deg,#0c0c10 25%,#45252d 90%)",
        color: "white",
      }}
    >
      <div style={{ fontSize: 60, color: "#ff897c", fontWeight: 700 }}>
        Reel
      </div>
      <div
        style={{
          fontSize: 94,
          letterSpacing: -4,
          marginTop: 38,
          fontWeight: 700,
        }}
      >
        Rank movies and shows
      </div>
      <div style={{ fontSize: 94, letterSpacing: -4, fontWeight: 700 }}>
        with friends.
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
