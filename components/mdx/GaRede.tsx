import type { Locale } from "@/types/content";

/**
 * Animação: o mesmo pacote indo pela internet pública (muitos saltos, chega por último)
 * e pelo Global Accelerator (entra no edge mais perto pelo IP anycast e segue pela rede da AWS).
 * Uso no MDX: <GaRede />. Animação só em CSS (.ga-* em globals.css).
 */

const TEXT = {
  pt: {
    user: "Usuário",
    region: "Região",
    internet: "Internet pública: muitos saltos, caminho que varia",
    ga: "Global Accelerator: entra no edge e segue pela rede da AWS",
    edge: "Edge",
    anycast: "IP anycast fixo",
    arrived: "chegou",
    steps: [
      "Sem o Global Accelerator, o pacote atravessa vários provedores até a região. Cada salto soma atraso e o caminho pode mudar.",
      "Com ele, o usuário conecta num dos 2 IPs fixos (anycast). Esse IP é anunciado em todos os edges, então o pacote entra no mais perto.",
      "Do edge em diante, o tráfego anda pela rede privada da AWS até a região saudável mais próxima.",
    ],
    figure: "Animação: internet pública com vários saltos comparada ao caminho pelo Global Accelerator",
  },
  en: {
    user: "User",
    region: "Region",
    internet: "Public internet: many hops, changing path",
    ga: "Global Accelerator: enters the edge and rides the AWS network",
    edge: "Edge",
    anycast: "Static anycast IP",
    arrived: "arrived",
    steps: [
      "Without Global Accelerator, the packet crosses several providers to reach the Region. Each hop adds delay and the path can change.",
      "With it, the user connects to one of 2 static (anycast) IPs. That IP is announced from every edge, so the packet enters the closest one.",
      "From the edge on, traffic travels on the private AWS network to the closest healthy Region.",
    ],
    figure: "Animation: the public internet with many hops compared with the Global Accelerator path",
  },
} as const;

const HOPS: [number, number][] = [
  [110, 42],
  [170, 82],
  [230, 42],
  [290, 82],
];

export function GaRede({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const route = [[40, 62], ...HOPS, [352, 62]].map(([x, y]) => `${x},${y}`).join(" ");
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 236" className="mx-auto w-full max-w-[560px]" aria-hidden>
        {/* faixa de cima: internet pública */}
        <polyline points={route} fill="none" stroke="var(--line)" strokeWidth={2} strokeDasharray="5 5" />
        {HOPS.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={8} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.4} />
        ))}
        <circle cx={40} cy={62} r={14} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
        <text x={40} y={94} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.user}
        </text>
        <rect x={340} y={44} width={54} height={36} rx={10} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.4} />
        <text x={367} y={66} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.region}
        </text>
        <text x={200} y={112} fontSize={12.5} fontWeight={700} textAnchor="middle" fill="var(--muted)">
          {t.internet}
        </text>
        <circle className="ga-p1" cx={40} cy={62} r={6} fill="var(--bad)" />

        {/* faixa de baixo: Global Accelerator */}
        <line x1={40} y1={164} x2={110} y2={164} stroke="var(--line)" strokeWidth={2} />
        <line x1={110} y1={164} x2={352} y2={164} stroke="var(--lilac)" strokeWidth={4} strokeLinecap="round" />
        <circle cx={40} cy={164} r={14} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
        <text x={40} y={196} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.user}
        </text>
        <rect x={88} y={148} width={46} height={32} rx={10} fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth={1.6} />
        <text x={111} y={168} fontSize={12} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.edge}
        </text>
        <text x={111} y={140} fontSize={11} fontWeight={700} textAnchor="middle" fill="var(--muted)">
          {t.anycast}
        </text>
        <rect x={340} y={146} width={54} height={36} rx={10} fill="var(--ok-soft)" stroke="var(--ok)" strokeWidth={1.6} />
        <text x={367} y={168} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.region}
        </text>
        <text className="ga-ok" x={367} y={200} fontSize={12} fontWeight={800} textAnchor="middle" fill="var(--ok)">
          ✓ {t.arrived}
        </text>
        <text x={200} y={226} fontSize={12.5} fontWeight={700} textAnchor="middle" fill="var(--muted)">
          {t.ga}
        </text>
        <circle className="ga-p2" cx={40} cy={164} r={6} fill="var(--ok)" />
      </svg>
      <ol className="flex list-decimal flex-col gap-1.5 pl-6 text-[15px] leading-snug">
        {t.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </figure>
  );
}
