// Ícone da app desenhado em JSX (letra B sobre fundo escuro), usado pelos ícones PWA e Apple
import { ImageResponse } from "next/og";

export function brandIcon(size: number, padding = 0) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#18181b",
          color: "#fafafa",
          fontSize: Math.round((size - padding * 2) * 0.6),
          fontWeight: 700,
        }}
      >
        B
      </div>
    ),
    { width: size, height: size },
  );
}
