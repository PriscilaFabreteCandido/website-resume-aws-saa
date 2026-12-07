import type { Locale } from "@/types/content";

/**
 * Desenhos do EFS.
 * <EfsMultiAz />: um file system, um mount target por AZ, EC2 de 3 AZs montando os mesmos arquivos
 *   (pontos em animateMotion subindo da EC2 para o EFS).
 * <EfsClasses />: o arquivo desce Standard → IA → Archive conforme fica sem acesso e, quando é lido,
 *   volta para o Standard ("on first access"). Animação em SMIL (animateMotion/animate), ciclo de 10s.
 * Os dois escondem a animação com prefers-reduced-motion (.anim-motion em globals.css).
 */

const TEXT = {
  pt: {
    efs: "Amazon EFS",
    efsSub: "mesmos arquivos para todos",
    az: ["AZ a", "AZ b", "AZ c"],
    mt: "mount target",
    sg: "SG: porta 2049",
    multiCaption: "Cada instância monta o EFS pelo mount target da sua AZ. Todas veem os mesmos arquivos, ao mesmo tempo.",
    multiFigure: "Desenho: instâncias de três AZs montando o mesmo EFS pelos mount targets",
    rows: [
      ["Standard", "dia 0", "≈ US$ 0,30 por GB/mês · leitura sem custo extra"],
      ["Infrequent Access", "30 dias parado", "≈ US$ 0,016 · paga por GB lido"],
      ["Archive", "90 dias parado", "≈ US$ 0,008 · aberto poucas vezes por ano"],
    ],
    back: "↺ arquivo lido de novo: volta ao Standard",
    backSub: "(política “on first access”)",
    classesCaption: "O lifecycle move sozinho os arquivos que ninguém abre. O caminho do arquivo não muda; só a classe e o preço. Preços aproximados de us-east-1.",
    classesFigure: "Animação: um arquivo do EFS descendo de Standard para IA e Archive, e voltando ao Standard quando é lido",
  },
  en: {
    efs: "Amazon EFS",
    efsSub: "same files for everyone",
    az: ["AZ a", "AZ b", "AZ c"],
    mt: "mount target",
    sg: "SG: port 2049",
    multiCaption: "Each instance mounts EFS through the mount target in its own AZ. All of them see the same files, at the same time.",
    multiFigure: "Drawing: instances in three AZs mounting the same EFS through mount targets",
    rows: [
      ["Standard", "day 0", "≈ US$ 0.30 per GB/month · no extra read cost"],
      ["Infrequent Access", "30 days idle", "≈ US$ 0.016 · pay per GB read"],
      ["Archive", "90 days idle", "≈ US$ 0.008 · opened a few times a year"],
    ],
    back: "↺ file read again: back to Standard",
    backSub: "(“on first access” policy)",
    classesCaption: "Lifecycle moves the files nobody opens on its own. The file's path doesn't change; only the class and the price. Approximate us-east-1 prices.",
    classesFigure: "Animation: an EFS file moving down from Standard to IA and Archive, and back to Standard when it is read",
  },
} as const;

const FIGURE = "flex flex-col gap-3 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6";
const CAPTION = "mx-auto max-w-[60ch] text-center text-sm leading-snug text-muted";

/* ---------- EFS em várias AZs ---------- */

const COLS = [8, 138, 268];

export function EfsMultiAz({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.multiFigure} className={FIGURE}>
      <svg viewBox="0 0 400 300" className="mx-auto w-full max-w-[520px]" aria-hidden>
        {/* linhas EC2 → mount target → EFS (embaixo das caixas) */}
        {COLS.map((x) => (
          <g key={x} fill="none" stroke="var(--muted)" strokeWidth={1.4} strokeDasharray="5 4">
            <path d={`M${x + 35} 236 L${x + 62} 176`} />
            <path d={`M${x + 89} 236 L${x + 62} 176`} />
            <path d={`M${x + 62} 130 L200 70`} />
          </g>
        ))}

        {/* dados subindo de cada AZ (embaixo das caixas: somem ao passar por elas) */}
        <g className="anim-motion">
          {COLS.map((x, i) => (
            <g key={x}>
              <circle r={6} fill="var(--accent)">
                <animateMotion dur="3s" begin={`${i * 0.6}s`} repeatCount="indefinite" path={`M${x + 35} 236 L${x + 62} 176 L${x + 62} 130 L200 70`} />
              </circle>
              <circle r={6} fill="var(--accent)">
                <animateMotion dur="3s" begin={`${1.5 + i * 0.6}s`} repeatCount="indefinite" path={`M${x + 89} 236 L${x + 62} 176 L${x + 62} 130 L200 70`} />
              </circle>
            </g>
          ))}
        </g>
        {/* o file system */}
        <rect x={90} y={10} width={220} height={60} rx={14} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
        <text x={200} y={36} fontSize={17} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.efs}
        </text>
        <text x={200} y={57} fontSize={12.5} textAnchor="middle" fill="var(--muted)">
          {t.efsSub}
        </text>

        {/* AZs */}
        {COLS.map((x, i) => (
          <g key={x}>
            <rect x={x} y={96} width={124} height={196} rx={12} fill="none" stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="3 4" />
            <text x={x + 10} y={114} fontSize={13} fill="var(--muted)">
              {t.az[i]}
            </text>
            <rect x={x + 10} y={130} width={104} height={46} rx={9} fill="var(--yellow-soft)" stroke="var(--warn)" strokeWidth={1.4} />
            <text x={x + 62} y={150} fontSize={13.5} fontWeight={800} textAnchor="middle" fill="var(--ink)">
              {t.mt}
            </text>
            <text x={x + 62} y={168} fontSize={12.5} textAnchor="middle" fill="var(--muted)">
              {t.sg}
            </text>
            {[x + 12, x + 66].map((ex) => (
              <g key={ex}>
                <rect x={ex} y={236} width={46} height={38} rx={9} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.4} />
                <text x={ex + 23} y={260} fontSize={13} fontWeight={800} textAnchor="middle" fill="var(--ink)">
                  EC2
                </text>
              </g>
            ))}
          </g>
        ))}

      </svg>
      <figcaption className={CAPTION}>{t.multiCaption}</figcaption>
    </figure>
  );
}

/* ---------- Classes e lifecycle ---------- */

const STEP = 70;
const ROW_Y = (i: number) => 10 + i * STEP;
const CY = (i: number) => ROW_Y(i) + 28;
// desce pela linha do tempo (x=34) e volta pela esquerda (x=12)
const FILE_PATH = `M34 ${CY(0)} V${CY(2)} H12 V${CY(0)} H34`;
const LEN = (CY(2) - CY(0)) * 2 + 22 * 2;
const P1 = (STEP / LEN).toFixed(3);
const P2 = ((STEP * 2) / LEN).toFixed(3);
const KEY_TIMES = "0;0.15;0.25;0.45;0.55;0.72;0.9;1";
const KEY_POINTS = `0;0;${P1};${P1};${P2};${P2};1;1`;
// quando cada linha fica acesa (o arquivo está nela)
const ROW_ON = [
  { values: "1;1;0;0;0;0;1;1", keyTimes: "0;0.15;0.2;0.5;0.55;0.86;0.9;1" },
  { values: "0;0;1;1;0;0", keyTimes: "0;0.22;0.25;0.45;0.5;1" },
  { values: "0;0;1;1;0;0", keyTimes: "0;0.52;0.55;0.72;0.76;1" },
];

export function EfsClasses({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.classesFigure} className={FIGURE}>
      <svg viewBox="0 0 400 270" className="mx-auto w-full max-w-[520px]" aria-hidden>
        {/* linha do tempo e caminho de volta */}
        <line x1={34} y1={CY(0)} x2={34} y2={CY(2)} stroke="var(--line)" strokeWidth={3} />
        <path d={`M34 ${CY(2)} H12 V${CY(0)} H30`} fill="none" stroke="var(--accent)" strokeOpacity={0.5} strokeWidth={1.6} strokeDasharray="4 4" />
        <path d={`M26 ${CY(0) - 5} L32 ${CY(0)} L26 ${CY(0) + 5}`} fill="none" stroke="var(--accent)" strokeOpacity={0.7} strokeWidth={1.6} />

        {t.rows.map(([name, when, detail], i) => {
          const y = ROW_Y(i);
          return (
            <g key={name}>
              <rect x={56} y={y} width={336} height={56} rx={10} fill="var(--sunken)" stroke="var(--line)" strokeWidth={1.4} />
              <text x={70} y={y + 24} fontSize={15} fontWeight={800} fill="var(--ink)">
                {name}
              </text>
              <text x={380} y={y + 24} fontSize={13} fontWeight={800} textAnchor="end" fill="var(--accent)">
                {when}
              </text>
              <text x={70} y={y + 45} fontSize={13} fill="var(--muted)">
                {detail}
              </text>
              <circle cx={34} cy={CY(i)} r={5} fill="var(--line)" />
            </g>
          );
        })}

        {/* volta ao Standard */}
        <text x={200} y={238} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--accent)">
          {t.back}
        </text>
        <text x={200} y={258} fontSize={12.5} textAnchor="middle" fill="var(--muted)">
          {t.backSub}
        </text>

        <g className="anim-motion">
          {/* linha onde o arquivo está fica destacada */}
          {ROW_ON.map((a, i) => (
            <rect key={i} x={56} y={ROW_Y(i)} width={336} height={56} rx={10} fill="none" stroke="var(--accent)" strokeWidth={2.4} opacity={0}>
              <animate attributeName="opacity" dur="10s" repeatCount="indefinite" values={a.values} keyTimes={a.keyTimes} />
            </rect>
          ))}
          {/* o arquivo */}
          <g>
            <path d="M-10 -13 h14 l6 6 v20 h-20 z" fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.8} strokeLinejoin="round" />
            <path d="M4 -13 v6 h6" fill="none" stroke="var(--ink)" strokeWidth={1.8} />
            <animateMotion dur="10s" repeatCount="indefinite" path={FILE_PATH} calcMode="linear" keyTimes={KEY_TIMES} keyPoints={KEY_POINTS} />
          </g>
        </g>
      </svg>
      <figcaption className={CAPTION}>{t.classesCaption}</figcaption>
    </figure>
  );
}
