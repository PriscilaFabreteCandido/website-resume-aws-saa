"use client";

import { useReducedMotion } from "@/components/Mascot";

const EASE = { calcMode: "spline", keyTimes: "0;0.5;1", keySplines: "0.45 0 0.55 1;0.45 0 0.55 1" } as const;

/**
 * Menina do rodapé, no mesmo estilo da nuvem mascote (traço azul-marinho grosso,
 * cores pastel, bochechas rosadas). Animada em SVG: flutua, pisca, acena e solta
 * um coraçãozinho. Para quem pede menos movimento, fica parada.
 */
export function Girl({ size = 64 }: { size?: number }) {
  const animate = !useReducedMotion();
  const a = (el: React.ReactNode) => (animate ? el : null);
  const ink = "#1E3A5F";
  const skin = "#FFE7D6";
  const hair = "#8A5A3C";
  const hoodie = "#CDBEF5";
  const coral = "#FF8FA0";

  return (
    <svg viewBox="0 0 120 112" width={size} height={Math.round((size * 112) / 120)} aria-hidden style={{ display: "block", overflow: "visible", flex: "none" }}>
      <ellipse cx="60" cy="108" rx="30" ry="4" fill={ink} opacity="0.08">
        {a(<animate attributeName="rx" values="30;24;30" dur="3.2s" repeatCount="indefinite" {...EASE} />)}
      </ellipse>

      {/* estrelinha */}
      <path d="M18 30l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#FFD66B" stroke={ink} strokeWidth="2" strokeLinejoin="round">
        {a(<animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" repeatCount="indefinite" />)}
      </path>

      {/* coraçãozinho que sobe da mão */}
      <g>
        {a(<animateTransform attributeName="transform" type="translate" values="0 6;2 -18" dur="2.8s" repeatCount="indefinite" />)}
        <path
          d="M101 50s-6-3.4-6-7.8c0-2.4 1.8-4 3.8-4 1 0 1.8.5 2.2 1.2.4-.7 1.2-1.2 2.2-1.2 2 0 3.8 1.6 3.8 4 0 4.4-6 7.8-6 7.8z"
          fill={coral}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
          opacity={animate ? 0 : 1}
        >
          {a(<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.6;1" dur="2.8s" repeatCount="indefinite" />)}
        </path>
      </g>

      {/* tudo que flutua */}
      <g>
        {a(<animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="3.2s" repeatCount="indefinite" {...EASE} />)}

        {/* coque com laço */}
        <circle cx="60" cy="19" r="10" fill={hair} stroke={ink} strokeWidth="3" />
        <path d="M70 15 L64 10 L64 20Z M70 15 L76 10 L76 20Z" fill={coral} stroke={ink} strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="70" cy="15" r="2" fill={ink} />

        {/* cabelo de trás */}
        <path d="M30 56C28 32 44 22 60 22s32 10 30 34c0 12-4 22-8 26H38c-4-4-8-14-8-26Z" fill={hair} stroke={ink} strokeWidth="3" strokeLinejoin="round" />

        {/* braço acenando (gira no ombro) */}
        <g>
          {a(
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 76 92;24 76 92;-6 76 92;24 76 92;0 76 92;0 76 92"
              keyTimes="0;0.1;0.2;0.3;0.4;1"
              dur="3s"
              repeatCount="indefinite"
            />,
          )}
          <path d="M76 94 L89 76" stroke={ink} strokeWidth="11" strokeLinecap="round" />
          <path d="M76 94 L89 76" stroke={hoodie} strokeWidth="6" strokeLinecap="round" />
          <circle cx="91" cy="72" r="6" fill={skin} stroke={ink} strokeWidth="3" />
        </g>

        {/* corpo (moletom) */}
        <path d="M36 108C36 92 46 84 60 84s24 8 24 24Z" fill={hoodie} stroke={ink} strokeWidth="3" strokeLinejoin="round" />
        <path d="M54 85 L60 92 L66 85" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        {/* rosto */}
        <circle cx="60" cy="54" r="27" fill={skin} stroke={ink} strokeWidth="3" />
        <path d="M33 52c1-16 13-25 27-24 14-1 26 8 27 24-7-8-17-12-27-9-10-3-20 1-27 9Z" fill={hair} stroke={ink} strokeWidth="3" strokeLinejoin="round" />

        <ellipse cx="50" cy="59" rx="3.6" ry="4.6" fill={ink}>
          {a(<animate attributeName="ry" values="4.6;4.6;0.5;4.6;4.6" keyTimes="0;0.9;0.94;0.98;1" dur="4.2s" repeatCount="indefinite" />)}
        </ellipse>
        <ellipse cx="70" cy="59" rx="3.6" ry="4.6" fill={ink}>
          {a(<animate attributeName="ry" values="4.6;4.6;0.5;4.6;4.6" keyTimes="0;0.9;0.94;0.98;1" dur="4.2s" repeatCount="indefinite" />)}
        </ellipse>
        <circle cx="51.4" cy="57" r="1.3" fill="#FFFFFF" />
        <circle cx="71.4" cy="57" r="1.3" fill="#FFFFFF" />
        <ellipse cx="43" cy="67" rx="6" ry="3.5" fill={coral} opacity="0.6" />
        <ellipse cx="77" cy="67" rx="6" ry="3.5" fill={coral} opacity="0.6" />
        <path d="M54.5 67q5.5 5.5 11 0" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
