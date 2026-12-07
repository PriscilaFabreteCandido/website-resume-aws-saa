import type { Locale } from "@/types/content";

/**
 * Animação do ciclo de vida do S3: o arquivo desce de classe conforme envelhece
 * (Standard → Standard-IA → Glacier Flexible → Deep Archive → expira), com o custo caindo.
 * Uso no MDX: <S3Lifecycle />. Animação só em CSS (.lc-* em globals.css), ciclo de 10s.
 */

const TEXT = {
  pt: {
    rows: [
      ["Standard", "dia 0", "≈ US$ 0,023 por GB/mês · acesso imediato"],
      ["Standard-IA", "30 dias", "≈ US$ 0,0125 · imediato, paga por leitura"],
      ["Glacier Flexible", "90 dias", "≈ US$ 0,0036 · volta em min. a 12 h"],
      ["Deep Archive", "365 dias", "≈ US$ 0,00099 · volta em 12 a 48 h"],
      ["Expira", "7 anos", "a regra apaga o objeto"],
    ],
    caption: "Uma regra de ciclo de vida move o objeto sozinha conforme ele envelhece. Preços aproximados de us-east-1, só para comparar.",
    figure: "Animação: um arquivo descendo pelas classes do S3 com o passar dos dias",
  },
  en: {
    rows: [
      ["Standard", "day 0", "≈ US$ 0.023 per GB/month · instant access"],
      ["Standard-IA", "30 days", "≈ US$ 0.0125 · instant, pay per read"],
      ["Glacier Flexible", "90 days", "≈ US$ 0.0036 · back in min. to 12 h"],
      ["Deep Archive", "365 days", "≈ US$ 0.00099 · back in 12 to 48 h"],
      ["Expires", "7 years", "the rule deletes the object"],
    ],
    caption: "A lifecycle rule moves the object on its own as it ages. Approximate us-east-1 prices, just for comparison.",
    figure: "Animation: a file moving down the S3 classes as days go by",
  },
} as const;

const STEP = 58;

export function S3Lifecycle({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-3 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 296" className="mx-auto w-full max-w-[520px]" aria-hidden>
        {/* linha do tempo à esquerda */}
        <line x1={30} y1={34} x2={30} y2={34 + STEP * 4} stroke="var(--line)" strokeWidth={3} />
        {t.rows.map(([name, when, detail], i) => {
          const y = 10 + i * STEP;
          const end = i === t.rows.length - 1;
          return (
            <g key={name}>
              <rect
                className={end ? "lc-row lc-row-end" : "lc-row"}
                style={{ animationDelay: `${i * 2}s` }}
                x={56}
                y={y}
                width={336}
                height={48}
                rx={10}
                fill="var(--sunken)"
                stroke="var(--line)"
                strokeWidth={1.4}
              />
              <text x={70} y={y + 21} fontSize={15} fontWeight={800} fill={end ? "var(--bad)" : "var(--ink)"}>
                {name}
              </text>
              <text x={380} y={y + 21} fontSize={14} fontWeight={800} textAnchor="end" fill="var(--accent)">
                {when}
              </text>
              <text x={70} y={y + 40} fontSize={13.5} fill="var(--muted)">
                {detail}
              </text>
              <circle cx={30} cy={y + 24} r={5} fill="var(--line)" />
            </g>
          );
        })}

        {/* o arquivo que desce */}
        <g className="lc-file">
          <path d="M19 20 h16 l6 6 v20 h-22 z" fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M35 20 v6 h6" fill="none" stroke="var(--ink)" strokeWidth={1.8} />
        </g>
      </svg>
      <figcaption className="mx-auto max-w-[60ch] text-center text-sm leading-snug text-muted">{t.caption}</figcaption>
    </figure>
  );
}
