import { ImageResponse } from "next/og";
import React from "react";

export const runtime = "edge";

export function GET() {
  const icon = React.createElement(
    "svg",
    { width: 192, height: 192, viewBox: "0 0 512 512" },
    React.createElement("rect", { width: 512, height: 512, rx: 112, fill: "#102b3c" }),
    React.createElement("path", { d: "M96 80h320v352H96z", fill: "none", stroke: "#8bff54", strokeOpacity: 0.22, strokeWidth: 4 }),
    React.createElement("path", { d: "M160 116h74v207h122v73H160z", fill: "#caff52" }),
    React.createElement("path", { d: "M295 116h57l-88 280h-57z", fill: "#f4ffdb" }),
    React.createElement("path", { d: "M356 116h-53l86 280h53z", fill: "#91f85e" }),
    React.createElement("circle", { cx: 382, cy: 102, r: 16, fill: "#d5ff4f" })
  );

  return new ImageResponse(
    React.createElement("div", {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#07111f",
      },
      children: icon,
    }),
    {
      width: 192,
      height: 192,
      headers: { "Cache-Control": "public, max-age=86400" },
    }
  );
}
