// Ícone da app desenhado em JSX (tesoura branca sobre o laranja da marca), usado pelos ícones PWA e Apple.
// A tesoura serve tanto à barbearia como ao salão de beleza.
import { ImageResponse } from "next/og";

export function brandIcon(size: number, padding = 0) {
  const glyph = Math.round((size - padding * 2) * 0.58);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ea580c",
        }}
      >
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
