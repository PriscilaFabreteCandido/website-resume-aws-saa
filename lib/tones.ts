import type { Tone } from "@/types/content";

/** soft = fundo pastel dos ícones; strong = barras de progresso e marcadores. */
export const tones: Record<Tone, { soft: string; strong: string }> = {
  sky: { soft: "#CDE8F7", strong: "#5FA8D3" },
  coral: { soft: "#FFD1D8", strong: "#F27C8D" },
  yellow: { soft: "#FFE7A3", strong: "#E9A928" },
  mint: { soft: "#C8F0DC", strong: "#3FB984" },
  lilac: { soft: "#E5DDFB", strong: "#8C76E0" },
};
