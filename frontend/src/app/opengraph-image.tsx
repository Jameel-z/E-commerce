import { ImageResponse } from "next/og";

export const alt =
  "961shop.com: laptops, computers, networking, CCTV and accessories in Lebanon";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background: "#ffffff",
          color: "#1f2937",
        }}
      >
        <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: -3 }}>
          <span style={{ color: "#4285F4" }}>9</span>
          <span style={{ color: "#EA4335" }}>6</span>
          <span style={{ color: "#FBBC05" }}>1</span>
          <span>shop.com</span>
        </div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 44, lineHeight: 1.25 }}>
          Laptops, computers, networking, CCTV and accessories in Lebanon
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 30, color: "#497dee" }}>
          Free delivery across Lebanon · Cash on delivery · Prices in USD, VAT included
        </div>
      </div>
    ),
    size
  );
}
