import { ImageResponse } from "next/og";

export const alt = "The Eritrean Love Music Archive";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Note: the default OG font has no Ethiopic glyphs, so this card uses Latin text only.
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#2F0911", color: "#FBF7EF", border: "18px solid #470E1A" }}>
        <div style={{ fontSize: 26, letterSpacing: 8, color: "#C9A45C" }}>FIQRI · AN ARCHIVE</div>
        <div style={{ fontSize: 84, marginTop: 24, lineHeight: 1.05 }}>The Eritrean Love Music Archive</div>
        <div style={{ fontSize: 32, marginTop: 28, color: "#EDE2CB" }}>Preserving the voices, melodies, and stories of Eritrean love.</div>
        <div style={{ display: "flex", marginTop: 48, height: 4, width: 220, background: "#C9A45C" }} />
      </div>
    ),
    size,
  );
}
