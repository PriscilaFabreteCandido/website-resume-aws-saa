"use client";

import { useEffect, useState } from "react";

export type MascotMood = "happy" | "sleepy" | "proud" | "curious" | "love";

const EASE = { calcMode: "spline", keyTimes: "0;0.5;1", keySplines: "0.45 0 0.55 1;0.45 0 0.55 1" } as const;

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * Mascote: uma nuvenzinha (é AWS, afinal). Animada com SVG (SMIL):
 * flutua, pisca e as folhas balançam. Para quem pede menos movimento, fica parada.
 */
export function Mascot({ mood = "happy", size = 200, fluid = false }: { mood?: MascotMood; size?: number; fluid?: boolean }) {
  const animate = !useReducedMotion();
  const a = (el: React.ReactNode) => (animate ? el : null);
  const blink = (dur: string) =>
    a(<animate attributeName="ry" values="5;5;0.6;5;5" keyTimes="0;0.9;0.94;0.98;1" dur={dur} repeatCount="indefinite" />);

  return (
    <svg
      viewBox="0 0 200 160"
      // fluid: ocupa a largura do elemento pai (o tamanho vem do CSS de quem usa).
      width={fluid ? "100%" : size}
      height={fluid ? undefined : Math.round(size * 0.8)}
      aria-hidden
      style={{ display: "block", overflow: "visible", flex: "none" }}
    >
      <ellipse cx="112" cy="146" rx="70" ry="7" fill="#1E3A5F" opacity="0.08">
        {a(<animate attributeName="rx" values="70;58;70" dur="3.2s" repeatCount="indefinite" {...EASE} />)}
      </ellipse>

      <g>
        {a(<animateTransform attributeName="transform" type="rotate" values="-5 40 140;6 40 140;-5 40 140" dur="3.6s" repeatCount="indefinite" {...EASE} />)}
        <path d="M38 140c-6-14 2-24 12-24-2-12 10-18 18-12" fill="none" stroke="#3FB984" strokeWidth="3" strokeLinecap="round" />
        <path d="M44 118c-10-2-14-10-12-18 8 0 14 6 12 18z" fill="#C8F0DC" stroke="#1E3A5F" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M60 112c2-10 10-14 18-12-2 8-8 14-18 12z" fill="#FFD1D8" stroke="#1E3A5F" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <g>
        {a(<animateTransform attributeName="transform" type="rotate" values="5 168 142;-6 168 142;5 168 142" dur="4.1s" repeatCount="indefinite" {...EASE} />)}
        <path d="M168 142c4-10 0-20-8-22" fill="none" stroke="#3FB984" strokeWidth="3" strokeLinecap="round" />
        <path d="M158 122c-8-4-10-12-6-18 8 2 12 10 6 18z" fill="#C8F0DC" stroke="#1E3A5F" strokeWidth="2.5" strokeLinejoin="round" />
      </g>

      <g>
        {a(<animateTransform attributeName="transform" type="translate" values="0 0;0 -7;0 0" dur="3.2s" repeatCount="indefinite" {...EASE} />)}
        <path
          d="M62 136C38 136 30 110 48 98C44 74 68 60 88 70C98 44 138 40 150 66C172 62 190 80 184 102C198 110 194 136 172 136Z"
          fill="#FFFFFF"
          stroke="#1E3A5F"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M70 128c18 4 76 4 100 0" fill="none" stroke="#E3F2FB" strokeWidth="6" strokeLinecap="round" />
        <ellipse cx="94" cy="112" rx="8" ry="4.5" fill="#FF8FA0" opacity="0.6" />
        <ellipse cx="152" cy="112" rx="8" ry="4.5" fill="#FF8FA0" opacity="0.6" />

        {mood === "happy" && (
          <>
            <ellipse cx="104" cy="100" rx="4" ry="5" fill="#1E3A5F">{blink("4.2s")}</ellipse>
            <ellipse cx="142" cy="100" rx="4" ry="5" fill="#1E3A5F">{blink("4.2s")}</ellipse>
            <path d="M116 110q7 7 14 0" fill="none" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
            <g>
              {a(<animateTransform attributeName="transform" type="rotate" values="-14 40 56;-6 40 56;-14 40 56" dur="2.6s" repeatCount="indefinite" {...EASE} />)}
              <rect x="18" y="40" width="44" height="32" rx="6" fill="#FFF4D6" stroke="#1E3A5F" strokeWidth="2.5" />
              <path d="M27 52h26M27 60h16" stroke="#1E3A5F" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </>
        )}
        {mood === "sleepy" && (
          <>
            <path d="M98 101q6 5 12 0M136 101q6 5 12 0" fill="none" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="123" cy="113" rx="4" ry="2.5" fill="#1E3A5F">
              {a(<animate attributeName="ry" values="2;3.5;2" dur="3.2s" repeatCount="indefinite" />)}
            </ellipse>
          </>
        )}
        {mood === "proud" && (
          <>
            <path d="M98 102q6 -6 12 0M136 102q6 -6 12 0" fill="none" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
            <path d="M114 109q9 10 18 0z" fill="#1E3A5F" stroke="#1E3A5F" strokeWidth="2.5" strokeLinejoin="round" />
          </>
        )}
        {mood === "love" && (
          <>
            <path d="M98 102q6 -6 12 0M136 102q6 -6 12 0" fill="none" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
            <path d="M116 110q7 7 14 0" fill="none" stroke="#1E3A5F" strokeWidth="3" strokeLinecap="round" />
            {/* coração que "bate" ao lado da nuvem */}
            <g transform="translate(176 92)">
              <g>
                {a(<animateTransform attributeName="transform" type="scale" values="1;1.18;1;1.12;1;1" keyTimes="0;0.12;0.24;0.36;0.48;1" dur="1.6s" repeatCount="indefinite" />)}
                <path
                  d="M0 14s-15-8.6-15-19.6C-15-11.6-10.4-16-5.4-16-2.6-16-.8-14.6 0-12.8.8-14.6 2.6-16 5.4-16 10.4-16 15-11.6 15-5.6 15 5.4 0 14 0 14z"
                  fill="#FF8FA0"
                  stroke="#1E3A5F"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </>
        )}
        {mood === "curious" && (
          <>
            <ellipse cx="104" cy="100" rx="4" ry="5" fill="#1E3A5F">{blink("3.6s")}</ellipse>
            <ellipse cx="142" cy="100" rx="4" ry="5" fill="#1E3A5F">{blink("3.6s")}</ellipse>
            <circle cx="123" cy="112" r="3.5" fill="#1E3A5F" />
            <g>
              {a(<animateTransform attributeName="transform" type="rotate" values="-8 180 70;8 180 70;-8 180 70" dur="2.2s" repeatCount="indefinite" {...EASE} />)}
              <circle cx="176" cy="66" r="16" fill="#E3F2FB" stroke="#1E3A5F" strokeWidth="3" />
              <path d="M187 78l12 12" stroke="#1E3A5F" strokeWidth="5" strokeLinecap="round" />
            </g>
          </>
        )}
      </g>

      {mood === "sleepy" && (
        <>
          <text x="164" y="56" fontFamily="var(--font-nunito), sans-serif" fontWeight={800} fontSize={18} fill="#5FA8D3" opacity={animate ? 0 : 1}>
            z
            {a(<animate attributeName="y" values="60;30" dur="2.8s" repeatCount="indefinite" />)}
            {a(<animate attributeName="opacity" values="0;1;0" dur="2.8s" repeatCount="indefinite" />)}
          </text>
          <text x="178" y="40" fontFamily="var(--font-nunito), sans-serif" fontWeight={800} fontSize={13} fill="#5FA8D3" opacity={animate ? 0 : 1}>
            z
            {a(<animate attributeName="y" values="48;18" dur="2.8s" begin="1.4s" repeatCount="indefinite" />)}
            {a(<animate attributeName="opacity" values="0;1;0" dur="2.8s" begin="1.4s" repeatCount="indefinite" />)}
          </text>
        </>
      )}
      {mood === "proud" && (
        <>
          <g>
            {a(<animateTransform attributeName="transform" type="rotate" values="0 30 63;90 30 63;0 30 63" dur="3s" repeatCount="indefinite" />)}
            <path d="M30 50l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#FFD66B" stroke="#1E3A5F" strokeWidth="2" strokeLinejoin="round" />
          </g>
          <path d="M176 30l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#FF8FA0" stroke="#1E3A5F" strokeWidth="2" strokeLinejoin="round">
            {a(<animate attributeName="opacity" values="0.35;1;0.35" dur="1.6s" repeatCount="indefinite" />)}
          </path>
          <circle cx="174" cy="70" r="4" fill="#8CCBEA">
            {a(<animate attributeName="r" values="3;5;3" dur="2s" repeatCount="indefinite" />)}
          </circle>
        </>
      )}
    </svg>
  );
}
