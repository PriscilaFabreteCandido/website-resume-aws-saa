import type { Locale } from "@/types/content";

/**
 * A VPC clássica da prova: 2 AZs, subnet pública (ALB e NAT Gateway) e privada (EC2),
 * Internet Gateway na borda. Pontos animados mostram os dois caminhos:
 * azul = usuário entra pelo ALB; amarelo = a EC2 privada sai pelo NAT (só saída).
 * Uso no MDX: <VpcArquitetura />. Animação em SVG (animateMotion), escondida com prefers-reduced-motion.
 */

const TEXT = {
  pt: {
    internet: "Internet",
    igw: "Internet Gateway",
    vpc: "VPC 10.0.0.0/16",
    az: ["AZ a", "AZ b"],
    pub: "Subnet pública",
    priv: "Subnet privada",
    nat: "NAT Gateway",
    routePub: "rota 0.0.0.0/0 → IGW",
    routePriv: "rota 0.0.0.0/0 → NAT",
    legendIn: "Usuário → IGW → ALB → EC2 (entrada)",
    legendOut: "EC2 privada → NAT → IGW → internet (só saída)",
    figure: "Desenho de uma VPC com subnets públicas e privadas em duas AZs",
  },
  en: {
    internet: "Internet",
    igw: "Internet Gateway",
    vpc: "VPC 10.0.0.0/16",
    az: ["AZ a", "AZ b"],
    pub: "Public subnet",
    priv: "Private subnet",
    nat: "NAT Gateway",
    routePub: "route 0.0.0.0/0 → IGW",
    routePriv: "route 0.0.0.0/0 → NAT",
    legendIn: "User → IGW → ALB → EC2 (inbound)",
    legendOut: "Private EC2 → NAT → IGW → internet (outbound only)",
    figure: "Drawing of a VPC with public and private subnets in two AZs",
  },
} as const;

const DASH = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.3, strokeDasharray: "6 5" };
const PATH_IN_A = "M200 40 L200 188 L107 340";
const PATH_IN_B = "M200 40 L200 188 L293 340";
const PATH_OUT = "M107 340 L107 236 L200 86 L200 40";

export function VpcArquitetura({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 470" className="mx-auto w-full max-w-[480px]" aria-hidden>
        {/* internet */}
        <rect x={140} y={6} width={120} height={34} rx={17} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.3} />
        <text x={200} y={28} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.internet}
        </text>

        {/* VPC e AZs */}
        <rect x={8} y={86} width={384} height={376} rx={16} {...DASH} />
        <text x={20} y={108} fontSize={14} fill="var(--muted)">
          {t.vpc}
        </text>
        {[18, 204].map((x, i) => (
          <g key={x}>
            <rect x={x} y={118} width={178} height={336} rx={12} {...DASH} strokeDasharray="3 4" />
            <text x={x + 12} y={136} fontSize={13} fill="var(--muted)">
              {t.az[i]}
            </text>
          </g>
        ))}

        {/* subnets e o que tem dentro */}
        {[26, 212].map((x) => (
          <g key={x}>
            <rect x={x} y={144} width={162} height={146} rx={10} fill="var(--ok-soft)" />
            <text x={x + 10} y={162} fontSize={13} fontWeight={800} fill="var(--ink)">
              {t.pub}
            </text>
            <text x={x + 81} y={279} fontSize={12} textAnchor="middle" fill="var(--muted)">
              {t.routePub}
            </text>

            <rect x={x} y={302} width={162} height={142} rx={10} fill="var(--accent-soft)" />
            <text x={x + 10} y={320} fontSize={13} fontWeight={800} fill="var(--ink)">
              {t.priv}
            </text>
            <text x={x + 81} y={428} fontSize={12} textAnchor="middle" fill="var(--muted)">
              {t.routePriv}
            </text>
          </g>
        ))}

        {/* caminhos (embaixo das caixas, para não riscar os nomes) */}
        <path d={PATH_IN_A} fill="none" stroke="var(--accent)" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 5" />
        <path d={PATH_IN_B} fill="none" stroke="var(--accent)" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="5 5" />
        <path d={PATH_OUT} fill="none" stroke="var(--warn)" strokeOpacity={0.45} strokeWidth={2} strokeDasharray="5 5" />

        {/* NAT Gateway (pública) e EC2 (privada) em cada AZ */}
        {[26, 212].map((x) => (
          <g key={x}>
            <rect x={x + 24} y={220} width={114} height={32} rx={8} fill="var(--yellow-soft)" stroke="var(--warn)" strokeWidth={1.4} />
            <text x={x + 81} y={241} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--ink)">
              {t.nat}
            </text>
            <rect x={x + 36} y={340} width={90} height={40} rx={10} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.4} />
            <text x={x + 81} y={365} fontSize={15} fontWeight={800} textAnchor="middle" fill="var(--ink)">
              EC2
            </text>
          </g>
        ))}

        {/* ALB atravessa as duas subnets públicas */}
        <rect x={60} y={172} width={280} height={32} rx={8} fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth={1.4} />
        <text x={200} y={193} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          ALB
        </text>

        {/* Internet Gateway na borda da VPC */}
        <rect x={140} y={70} width={120} height={32} rx={8} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.4} />
        <text x={200} y={91} fontSize={13} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.igw}
        </text>

        {/* pontos andando por cima de tudo */}
        <g className="anim-motion">
          <circle r={7} fill="var(--accent)">
            <animateMotion dur="4s" repeatCount="indefinite" path={PATH_IN_A} />
          </circle>
          <circle r={7} fill="var(--accent)">
            <animateMotion dur="4s" begin="2s" repeatCount="indefinite" path={PATH_IN_B} />
          </circle>
          <circle r={7} fill="var(--warn)">
            <animateMotion dur="4s" begin="1s" repeatCount="indefinite" path={PATH_OUT} />
          </circle>
        </g>
      </svg>
      <ul className="mx-auto flex flex-col gap-1.5 text-sm leading-snug text-muted">
        <li className="flex items-center gap-2">
          <span className="size-3 shrink-0 rounded-full bg-accent" aria-hidden />
          {t.legendIn}
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 shrink-0 rounded-full bg-warn" aria-hidden />
          {t.legendOut}
        </li>
      </ul>
    </figure>
  );
}
