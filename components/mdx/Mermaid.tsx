"use client";

import { useEffect, useId, useState } from "react";

/**
 * Renderiza um diagrama Mermaid no navegador. A biblioteca só é baixada
 * nas páginas que têm diagrama, e o desenho acompanha o modo claro/escuro.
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
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          fontFamily: "var(--font-nunito-sans), system-ui, sans-serif",
          themeVariables: dark
            ? {
                primaryColor: "#1F4063",
                primaryTextColor: "#EEF4FA",
                primaryBorderColor: "#8CCBEA",
                lineColor: "#A9B8CC",
                secondaryColor: "#3D2A1E",
                tertiaryColor: "#213854",
                background: "#1A2E4A",
                edgeLabelBackground: "#1A2E4A",
              }
            : {
                primaryColor: "#E3F2FB",
                primaryTextColor: "#1E3A5F",
                primaryBorderColor: "#1E3A5F",
                lineColor: "#5B6B80",
                secondaryColor: "#FFEBDD",
                tertiaryColor: "#F5F8FB",
                background: "#FFFFFF",
                edgeLabelBackground: "#FFFFFF",
              },
        });
        const { svg } = await mermaid.render(`${id}-${dark ? "d" : "l"}`, chart);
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
    <figure className="not-prose my-2 overflow-x-auto rounded-[26px] border-[1.5px] border-line p-6">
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
