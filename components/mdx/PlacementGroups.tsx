import type { Locale } from "@/types/content";

/**
 * Desenhos dos placement groups da EC2: racks (retângulos) e instâncias (círculos) dentro da AZ.
 *   <PlacementGroups />  → Cluster, Spread e Partition lado a lado (um embaixo do outro no celular)
 *   <PartitionFalha />   → partition com um rack falhando: só aquela partição cai
 * SVG puro com as cores do tema (funciona no modo escuro).
 */

const TEXT = {
  pt: {
    az: "AZ",
    oneAz: "1 AZ",
    rack: "Rack",
    instance: "Instância EC2",
    cluster: ["Cluster", "Todos juntos, numa AZ", "Rápido, mas cai junto", "HPC, baixa latência"],
    spread: ["Spread", "1 instância por rack", "Máx. 7 por AZ", "Poucas e críticas"],
    partition: ["Partition", "Grupos em racks próprios", "Centenas de instâncias", "Hadoop, Kafka, Cassandra"],
    failTitle: "Um rack da partição 2 falha",
    down: "caiu",
    up: "no ar",
    failCaption:
      "A falha derruba só a partição 2. As partições 1 e 3 nem sentem. Se cada cópia de um dado está numa partição diferente, sobram cópias vivas.",
    figure: "Desenho dos três tipos de placement group",
    figureFail: "Desenho de um partition placement group com um rack falhando",
  },
  en: {
    az: "AZ",
    oneAz: "1 AZ",
    rack: "Rack",
    instance: "EC2 instance",
    cluster: ["Cluster", "All together, in one AZ", "Fast, but fails together", "HPC, low latency"],
    spread: ["Spread", "1 instance per rack", "Max 7 per AZ", "Few and critical"],
    partition: ["Partition", "Groups on their own racks", "Hundreds of instances", "Hadoop, Kafka, Cassandra"],
    failTitle: "A rack in partition 2 fails",
    down: "down",
    up: "up",
    failCaption:
      "The failure takes down only partition 2. Partitions 1 and 3 don't notice. If each copy of a piece of data is in a different partition, live copies remain.",
    figure: "Drawing of the three placement group types",
    figureFail: "Drawing of a partition placement group with a failing rack",
  },
} as const;

const RACK = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.2 };
const RACK_BAD = { fill: "var(--bad-soft)", stroke: "var(--bad)", strokeWidth: 1.6 };
const INST = { fill: "var(--lilac-soft)", stroke: "var(--lilac)", strokeWidth: 1.2 };
const DASH = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.2, strokeDasharray: "5 4" };

function Az({ label, w = 240, h = 230 }: { label: string; w?: number; h?: number }) {
  return (
    <>
      <rect x={10} y={10} width={w} height={h} rx={14} {...DASH} />
      <text x={24} y={33} fontSize={17} fill="var(--muted)">
        {label}
      </text>
    </>
  );
}

function ClusterSvg({ az }: { az: string }) {
  const xs = [115, 145];
  const ys = [80, 130, 180];
  return (
    <svg viewBox="0 0 260 250" className="w-full" aria-hidden>
      <Az label={az} />
      <rect x={90} y={45} width={80} height={180} rx={6} {...RACK} />
      {ys.map((y) => xs.map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={13} {...INST} />))}
    </svg>
  );
}

function SpreadSvg({ az }: { az: string }) {
  const xs = [32, 87, 142, 197];
  return (
    <svg viewBox="0 0 260 250" className="w-full" aria-hidden>
      <Az label={az} />
      {xs.map((x) => (
        <g key={x}>
          <rect x={x} y={45} width={42} height={180} rx={6} {...RACK} />
          <circle cx={x + 21} cy={135} r={13} {...INST} />
        </g>
      ))}
    </svg>
  );
}

/** Três partições; `failed` (1–3) pinta o rack daquela partição de vermelho. */
function PartitionSvg({ az, failed, status }: { az: string; failed?: number; status?: { up: string; down: string } }) {
  const xs = [22, 97, 172];
  const rows = [86, 112, 138, 164, 190];
  return (
    <svg viewBox={`0 0 260 ${status ? 272 : 250}`} className="w-full" aria-hidden>
      <Az label={az} h={status ? 252 : 230} />
      {xs.map((x, i) => {
        const bad = failed === i + 1;
        return (
          <g key={x}>
            <rect x={x} y={40} width={66} height={192} rx={8} {...DASH} />
            <text x={x + 33} y={58} fontSize={15} textAnchor="middle" fill="var(--ink)">
              P{i + 1}
            </text>
            <rect x={x + 9} y={68} width={48} height={156} rx={6} {...(bad ? RACK_BAD : RACK)} />
            {rows.map((y) =>
              [x + 22, x + 44].map((cx) => (
                <circle key={`${cx}-${y}`} cx={cx} cy={y} r={9} {...(bad ? { ...INST, fill: "var(--bad-soft)", stroke: "var(--bad)" } : INST)} />
              )),
            )}
            {bad && (
              <path
                d={`M${x + 14} 74 L${x + 52} 218 M${x + 52} 74 L${x + 14} 218`}
                stroke="var(--bad)"
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            {status && (
              <text x={x + 33} y={252} fontSize={13} fontWeight={700} textAnchor="middle" fill={bad ? "var(--bad)" : "var(--ok)"}>
                {bad ? `✕ ${status.down}` : `✓ ${status.up}`}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Legend({ rack, instance }: { rack: string; instance: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-muted">
      <span className="flex items-center gap-2">
        <svg width="16" height="22" aria-hidden>
          <rect x="1" y="1" width="14" height="20" rx="3" {...RACK} />
        </svg>
        {rack}
      </span>
      <span className="flex items-center gap-2">
        <svg width="20" height="20" aria-hidden>
          <circle cx="10" cy="10" r="8" {...INST} />
        </svg>
        {instance}
      </span>
    </div>
  );
}

export function PlacementGroups({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const panels = [
    { txt: t.cluster, svg: <ClusterSvg az={t.oneAz} /> },
    { txt: t.spread, svg: <SpreadSvg az={t.az} /> },
    { txt: t.partition, svg: <PartitionSvg az={t.az} /> },
  ];
  return (
    <figure aria-label={t.figure} className="@container flex flex-col gap-5 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <div className="grid gap-6 @lg:grid-cols-3 @lg:gap-3">
        {panels.map(({ txt, svg }) => (
          <div key={txt[0]} className="mx-auto flex w-full max-w-[210px] flex-col items-center gap-1.5 text-center @lg:max-w-[280px]">
            <p className="font-display text-lg font-extrabold">{txt[0]}</p>
            {svg}
            <p className="font-semibold leading-snug">{txt[1]}</p>
            <p className="text-sm leading-snug text-muted">
              {txt[2]}
              <br />
              {txt[3]}
            </p>
          </div>
        ))}
      </div>
      <Legend rack={t.rack} instance={t.instance} />
    </figure>
  );
}

export function PartitionFalha({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figureFail} className="flex flex-col items-center gap-3 rounded-[26px] bg-surface p-4 text-center ring-[1.5px] ring-line sm:p-6">
      <p className="font-display text-lg font-extrabold">{t.failTitle}</p>
      <div className="w-full max-w-[340px]">
        <PartitionSvg az={t.az} failed={2} status={{ up: t.up, down: t.down }} />
      </div>
      <figcaption className="max-w-[46ch] text-sm leading-relaxed text-muted">{t.failCaption}</figcaption>
      <Legend rack={t.rack} instance={t.instance} />
    </figure>
  );
}
