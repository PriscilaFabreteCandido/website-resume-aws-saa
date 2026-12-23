import type { Locale } from "@/types/content";

/**
 * Animação "corrida da recuperação": a região principal cai e cada estratégia de DR volta no seu tempo.
 * As barras ilustram a ordem, não estão em escala. Uso no MDX: <DrEstrategias />.
 * Animação só em CSS (.dr-* em globals.css).
 */

const TEXT = {
  pt: {
    down: "A região principal caiu. Quem volta primeiro?",
    rows: [
      ["Backup and restore", "só cópias guardadas", "horas"],
      ["Pilot light", "dados replicando", "dezenas de min"],
      ["Warm standby", "tudo ligado, pequeno", "minutos"],
      ["Ativo-ativo", "tudo ligado, inteiro", "quase zero"],
    ],
    note: "Embaixo de cada nome está o que já existe na região reserva. Quanto mais coisa ligada, mais rápida é a volta, e mais cara é a conta. As barras mostram a ordem, sem escala real.",
    figure: "Animação: tempo de volta de cada estratégia de recuperação de desastre, da mais lenta (backup and restore) à mais rápida (ativo-ativo)",
  },
  en: {
    down: "The primary Region is down. Who's back first?",
    rows: [
      ["Backup and restore", "only stored copies", "hours"],
      ["Pilot light", "data replicating", "tens of min"],
      ["Warm standby", "all on, scaled down", "minutes"],
      ["Active-active", "all on, full size", "near zero"],
    ],
    note: "Under each name is what already exists in the standby Region. The more is running, the faster the recovery and the higher the bill. Bars show the order, not real scale.",
    figure: "Animation: recovery time of each disaster recovery strategy, from the slowest (backup and restore) to the fastest (active-active)",
  },
} as const;

export function DrEstrategias({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 232" className="mx-auto w-full max-w-[560px]" aria-hidden>
        <circle cx={14} cy={16} r={7} fill="var(--bad)" />
        <text x={28} y={21} fontSize={14} fontWeight={800} fill="var(--ink)">
          {t.down}
        </text>
        {t.rows.map(([name, on, time], i) => {
          const y = 44 + i * 48;
          return (
            <g key={name}>
              <text x={6} y={y + 14} fontSize={13.5} fontWeight={800} fill="var(--ink)">
                {name}
              </text>
              <text x={6} y={y + 30} fontSize={12} fontWeight={600} fill="var(--muted)">
                {on}
              </text>
              <rect x={158} y={y + 8} width={138} height={16} rx={8} fill="var(--sunken)" stroke="var(--line)" strokeWidth={1.4} />
              <rect className={`dr-bar dr-bar${i + 1}`} x={158} y={y + 8} width={138} height={16} rx={8} fill="var(--ok)" />
              <text className={`dr-time${i + 1}`} x={304} y={y + 21} fontSize={12.5} fontWeight={800} fill="var(--ink)">
                {time}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="text-[15px] leading-snug">{t.note}</figcaption>
    </figure>
  );
}
