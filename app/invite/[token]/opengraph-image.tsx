import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getInvitation } from "@/lib/invitation";

export const dynamic = "force-dynamic";
export const alt = "Undangan perayaan ulang tahun ke-65";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RINGS = Array.from(
  { length: 65 },
  (_, i) => `<circle cx="29" r="67" transform="rotate(${(i * 360) / 65})"/>`,
).join("");
const ROSETTE = `data:image/svg+xml;base64,${Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="340" viewBox="-100 -100 200 200"><g fill="none" stroke="#C6A66B" stroke-width=".4">${RINGS}<circle r="98.5"/><circle r="36"/></g></svg>`,
).toString("base64")}`;

// Hanya nama yang berulang tahun; nama tamu tidak pernah dicantumkan.
export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const [font, invitation] = await Promise.all([
    readFile(join(process.cwd(), "assets/cormorant-garamond-latin-600-normal.woff")),
    getInvitation((await params).token),
  ]);
  const name = invitation?.event.is_published ? invitation.event.celebrant_name : "";

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", padding: 28, background: "#F8F7F3", color: "#33312D", fontFamily: "Cormorant" }}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", border: "2px solid #C6A66B", padding: "0 64px" }}>
          <div style={{ display: "flex", position: "relative", width: 340, height: 340, alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img src={ROSETTE} width={340} height={340} style={{ position: "absolute", top: 0, left: 0 }} />
            <div style={{ fontSize: 88, marginTop: -14 }}>65</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, marginLeft: 56 }}>
            <div style={{ fontSize: 28, letterSpacing: 6 }}>UNDANGAN ISTIMEWA</div>
            <div style={{ fontSize: 48, marginTop: 20, lineHeight: 1.1 }}>Perayaan Ulang Tahun ke-65</div>
            {name && (
              <div style={{ fontSize: name.length > 24 ? 58 : 76, marginTop: 20, lineHeight: 1.05 }}>{name}</div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Cormorant", data: font, weight: 600, style: "normal" }] },
  );
}
