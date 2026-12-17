import { ImageResponse } from "next/og";

export const alt = "Workshop KMTETI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: "linear-gradient(135deg, #1e0339, #7C3AED)",
          color: "#fff",
          fontSize: 88,
          fontWeight: 700,
        }}
      >
        {alt}
      </div>
    ),
    size,
  );
}
