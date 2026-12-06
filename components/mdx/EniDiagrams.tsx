import type { Locale } from "@/types/content";

/**
 * Desenhos da ENI (Elastic Network Interface).
 *   <EniFailover />    → animação: a EC2 principal falha e a ENI (com o IP fixo) passa para a reserva
 *   <EniDuasRedes />   → uma instância com duas ENIs em duas subnets, cada uma com o seu security group
 * SVG com as cores do tema; a animação é só CSS (classes .eni-* em globals.css) e respeita
 * prefers-reduced-motion (mostra o estado final, com a ENI já na reserva).
 */

const TEXT = {
  pt: {
    clients: "Clientes usam sempre 10.0.1.50",
    subnet: "Subnet · AZ a",
    a: ["EC2 A", "principal"],
    b: ["EC2 B", "reserva"],
    failed: "✕ falhou",
    takes: "✓ assume",
    steps: [
      "A EC2 A atende pelo IP 10.0.1.50, que pertence à ENI secundária, não à instância.",
      "A EC2 A falha.",
      "Você (ou um script) desanexa a ENI e anexa na EC2 B, na mesma AZ. O IP, o Elastic IP, o MAC e os security groups vão junto.",
    ],
    figure: "Animação: a ENI passa da instância que falhou para a reserva",
    vpc: "VPC · AZ a",
    subA: ["Subnet A", "aplicação"],
    subB: ["Subnet B", "gerência"],
    eth0: ["eth0 (primária)", "SG: web, 443"],
    eth1: ["eth1 (secundária)", "SG: admin, 22"],
    caption:
      "Uma instância, duas ENIs em subnets diferentes da mesma AZ, cada uma com o seu security group: o tráfego dos usuários e o de administração ficam separados.",
    figure2: "Desenho: uma instância com duas ENIs em duas subnets",
  },
  en: {
    clients: "Clients always use 10.0.1.50",
    subnet: "Subnet · AZ a",
    a: ["EC2 A", "primary"],
    b: ["EC2 B", "standby"],
    failed: "✕ failed",
    takes: "✓ takes over",
    steps: [
      "EC2 A serves on IP 10.0.1.50, which belongs to the secondary ENI, not to the instance.",
      "EC2 A fails.",
      "You (or a script) detach the ENI and attach it to EC2 B, in the same AZ. The IP, Elastic IP, MAC and security groups go with it.",
    ],
    figure: "Animation: the ENI moves from the failed instance to the standby",
    vpc: "VPC · AZ a",
    subA: ["Subnet A", "application"],
    subB: ["Subnet B", "management"],
    eth0: ["eth0 (primary)", "SG: web, 443"],
    eth1: ["eth1 (secondary)", "SG: admin, 22"],
    caption:
      "One instance, two ENIs in different subnets of the same AZ, each with its own security group: user traffic and admin traffic stay apart.",
    figure2: "Drawing: one instance with two ENIs in two subnets",
  },
} as const;

const DASH = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.4, strokeDasharray: "6 5" };
const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };
const ENI = { fill: "var(--lilac-soft)", stroke: "var(--lilac)", strokeWidth: 1.8 };

export function EniFailover({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 290" className="mx-auto w-full max-w-[520px]" aria-hidden>
        {/* clientes */}
        <rect x={10} y={8} width={380} height={44} rx={12} fill="var(--accent-soft)" />
        <text x={200} y={36} fontSize={18} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.clients}
        </text>

        {/* subnet */}
        <rect x={10} y={68} width={380} height={212} rx={14} {...DASH} />
        <text x={24} y={90} fontSize={15} fill="var(--muted)">
          {t.subnet}
        </text>

        {/* EC2 A (falha) */}
        <rect className="eni-a-box" x={25} y={160} width={160} height={106} rx={12} {...BOX} />
        <text className="eni-a-x" x={105} y={190} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--bad)" opacity={0}>
          {t.failed}
        </text>
        <text x={105} y={222} fontSize={21} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.a[0]}
        </text>
        <text x={105} y={248} fontSize={15} textAnchor="middle" fill="var(--muted)">
          {t.a[1]}
        </text>

        {/* EC2 B (reserva) */}
        <rect className="eni-b-box" x={215} y={160} width={160} height={106} rx={12} {...BOX} />
        <text className="eni-b-ok" x={295} y={190} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ok)" opacity={0}>
          {t.takes}
        </text>
        <text x={295} y={222} fontSize={21} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.b[0]}
        </text>
        <text x={295} y={248} fontSize={15} textAnchor="middle" fill="var(--muted)">
          {t.b[1]}
        </text>

        {/* ENI: anda da EC2 A para a EC2 B, levando a conexão com os clientes */}
        <g className="eni-move">
          <line className="eni-flow" x1={105} y1={52} x2={105} y2={112} stroke="var(--accent)" strokeWidth={2.5} strokeDasharray="6 6" />
          <line x1={105} y1={150} x2={105} y2={160} stroke="var(--lilac)" strokeWidth={2.5} />
          <rect x={35} y={112} width={140} height={38} rx={9} {...ENI} />
          <text x={105} y={137} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
            ENI · 10.0.1.50
          </text>
        </g>
      </svg>
      <ol className="mx-auto flex max-w-[60ch] list-decimal flex-col gap-1 pl-5 text-sm leading-snug text-muted">
        {t.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </figure>
  );
}

export function EniDuasRedes({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure2} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 340 396" className="mx-auto w-full max-w-[360px]" aria-hidden>
        <rect x={10} y={10} width={320} height={376} rx={16} {...DASH} />
        <text x={26} y={34} fontSize={15} fill="var(--muted)">
          {t.vpc}
        </text>

        {/* subnet A (em cima) com a eth0 */}
        <rect x={26} y={46} width={288} height={124} rx={12} fill="var(--accent-soft)" />
        <text x={42} y={72} fontSize={16} fontWeight={800} fill="var(--ink)">
          {t.subA[0]}
        </text>
        <text x={42} y={92} fontSize={14} fill="var(--muted)">
          {t.subA[1]}
        </text>
        <rect x={95} y={106} width={150} height={50} rx={9} {...ENI} />
        <text x={170} y={127} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.eth0[0]}
        </text>
        <text x={170} y={146} fontSize={13} textAnchor="middle" fill="var(--muted)">
          {t.eth0[1]}
        </text>

        {/* instância no meio */}
        <line x1={170} y1={156} x2={170} y2={182} stroke="var(--lilac)" strokeWidth={2.5} />
        <rect x={115} y={182} width={110} height={44} rx={12} {...BOX} fill="var(--surface)" />
        <text x={170} y={210} fontSize={18} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          EC2
        </text>
        <line x1={170} y1={226} x2={170} y2={252} stroke="var(--lilac)" strokeWidth={2.5} />

        {/* subnet B (embaixo) com a eth1 */}
        <rect x={26} y={238} width={288} height={132} rx={12} fill="var(--yellow-soft)" />
        <rect x={95} y={252} width={150} height={50} rx={9} {...ENI} />
        <text x={170} y={273} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.eth1[0]}
        </text>
        <text x={170} y={292} fontSize={13} textAnchor="middle" fill="var(--muted)">
          {t.eth1[1]}
        </text>
        <text x={42} y={334} fontSize={16} fontWeight={800} fill="var(--ink)">
          {t.subB[0]}
        </text>
        <text x={42} y={354} fontSize={14} fill="var(--muted)">
          {t.subB[1]}
        </text>
      </svg>
      <figcaption className="mx-auto max-w-[60ch] text-center text-sm leading-snug text-muted">{t.caption}</figcaption>
    </figure>
  );
}
