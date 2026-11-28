"use client";

import { useEffect, useId, useState } from "react";

/**
 * Classes de cor prontas para os nós dos fluxogramas. No MDX, use assim:
 *   A[Texto]:::azul --> B[Outro]:::destaque
 * Cores: azul (informação), coral, amarelo, menta (ok), lilas, cinza e destaque (coral forte).
 */
const PALETTE = {
  light: {
    azul: "fill:#E3F2FB,stroke:#2F6FB0,color:#1E3A5F",
    coral: "fill:#FFE5EA,stroke:#F27C8D,color:#1E3A5F",
    amarelo: "fill:#FFF4D6,stroke:#E9A928,color:#1E3A5F",
    menta: "fill:#DDF5EA,stroke:#3FB984,color:#1E3A5F",
    lilas: "fill:#F0EBFD,stroke:#8C76E0,color:#1E3A5F",
    cinza: "fill:#F5F8FB,stroke:#5B6B80,color:#1E3A5F",
    destaque: "fill:#FF8FA0,stroke:#1E3A5F,color:#1E3A5F",
  },
  dark: {
    azul: "fill:#1F4063,stroke:#8CCBEA,color:#EEF4FA",
    coral: "fill:#3F2030,stroke:#FF9AAE,color:#EEF4FA",
    amarelo: "fill:#3A3320,stroke:#FFC266,color:#EEF4FA",
    menta: "fill:#173D33,stroke:#6FD6A8,color:#EEF4FA",
    lilas: "fill:#2D2A55,stroke:#C7B8FF,color:#EEF4FA",
    cinza: "fill:#213854,stroke:#A9B8CC,color:#EEF4FA",
    destaque: "fill:#FF8FA0,stroke:#FF8FA0,color:#13233A",
  },
};

/** Acrescenta as classes de cor no fim dos fluxogramas (flowchart/graph). */
function withPalette(chart: string, dark: boolean): string {
  if (!/^\s*(flowchart|graph)\b/.test(chart)) return chart;
  const defs = Object.entries(dark ? PALETTE.dark : PALETTE.light)
    .map(([name, style]) => `  classDef ${name} ${style},stroke-width:2px`)
    .join("\n");
  return `${chart}\n${defs}`;
}

function themeCss(dark: boolean): string {
  const pill = dark ? "#213854" : "#F5F8FB";
  const muted = dark ? "#A9B8CC" : "#5B6B80";
  return `
    .node rect, .node polygon, .node circle, .node path { stroke-width: 2px; }
    .node rect { rx: 14px; ry: 14px; }
    .nodeLabel, .nodeLabel p { font-weight: 700; }
    .edgeLabel, .edgeLabel p, .labelBkg { background-color: ${pill} !important; color: ${muted}; font-size: 13px; }
    .edgeLabel p { padding: 2px 10px; border-radius: 999px; }
    .flowchart-link { stroke-width: 2px; }
    .cluster rect { rx: 18px; ry: 18px; stroke-dasharray: 5 4; }
  `;
}

/**
 * Renderiza um diagrama Mermaid no navegador, no tema do site (pastel, cantos
 * arredondados, Nunito). A biblioteca só é baixada nas páginas que têm diagrama,
 * e o desenho acompanha o modo claro/escuro.
 */
export function Mermaid({ chart, loading, error }: { chart: string; loading: string; error: string }) {
  const id = `mmd-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    const update = () => setDark(el.classList.contains("dark"));
    update();
    const obs = new MutationObserver(update);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        const ink = dark ? "#EEF4FA" : "#1E3A5F";
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
          flowchart: { curve: "basis", padding: 18, nodeSpacing: 46, rankSpacing: 56, useMaxWidth: true },
          themeVariables: {
            fontSize: "15px",
            primaryColor: dark ? "#1A2E4A" : "#FFFFFF",
            primaryTextColor: ink,
            primaryBorderColor: dark ? "#8CCBEA" : "#1E3A5F",
            secondaryColor: dark ? "#3A3320" : "#FFF4D6",
            tertiaryColor: dark ? "#213854" : "#F5F8FB",
            lineColor: dark ? "#A9B8CC" : "#5B6B80",
            textColor: ink,
            background: dark ? "#1A2E4A" : "#FFFFFF",
            edgeLabelBackground: dark ? "#213854" : "#F5F8FB",
            clusterBkg: dark ? "#213854" : "#F5F8FB",
            clusterBorder: dark ? "#2C4566" : "#C9D6E3",
          },
          themeCSS: themeCss(dark),
        });
        const { svg } = await mermaid.render(`${id}-${dark ? "d" : "l"}`, withPalette(chart, dark));
        if (!cancelled) {
          setSvg(svg);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [chart, dark, id]);

  return (
    <figure className="not-prose my-2 overflow-x-auto rounded-[26px] bg-sunken px-4 py-7 sm:px-6">
      {failed ? (
        <p className="text-[15px] text-bad">{error}</p>
      ) : svg ? (
        <div className="flex justify-center [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p className="text-center text-[15px] text-muted">{loading}</p>
      )}
    </figure>
  );
}
