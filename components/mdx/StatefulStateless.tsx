import type { Locale } from "@/types/content";

/**
 * Animação “stateful vs stateless”: a requisição entra pela 443 nos dois casos; a resposta
 * passa sozinha pelo security group e é barrada pela NACL sem regra de saída.
 * Uso no MDX: <StatefulStateless />. Animação só em CSS (.sn-* em globals.css).
 */

const TEXT = {
  pt: {
    client: "Cliente",
    req: "requisição → 443",
    res: "← resposta",
    sg: {
      title: "Security group · stateful",
      rule: "Regra: entrada 443 liberada",
      result: "✓ a resposta volta sozinha",
    },
    nacl: {
      title: "NACL · stateless",
      rule: "Regras: entrada 443 ✓ · saída: nenhuma",
      result: "✕ resposta barrada: falta saída 1024–65535",
    },
    figure: "Animação: a resposta passa pelo security group e é barrada pela NACL",
  },
  en: {
    client: "Client",
    req: "request → 443",
    res: "← response",
    sg: {
      title: "Security group · stateful",
      rule: "Rule: inbound 443 allowed",
      result: "✓ the response goes back on its own",
    },
    nacl: {
      title: "NACL · stateless",
      rule: "Rules: inbound 443 ✓ · outbound: none",
      result: "✕ response blocked: no outbound 1024–65535",
    },
    figure: "Animation: the response passes the security group and is blocked by the NACL",
  },
} as const;

const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };

function Lane({ stateful, t }: { stateful: boolean; t: (typeof TEXT)["pt"] | (typeof TEXT)["en"] }) {
  const lane = stateful ? t.sg : t.nacl;
  return (
    <svg viewBox="0 0 400 172" className="mx-auto w-full max-w-[520px]" aria-hidden>
      <text x={10} y={20} fontSize={16} fontWeight={800} fill="var(--ink)">
        {lane.title}
      </text>

      <rect x={10} y={36} width={80} height={80} rx={12} {...BOX} />
      <text x={50} y={81} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--ink)">
        {t.client}
      </text>
      <rect x={310} y={36} width={80} height={80} rx={12} {...BOX} />
      <text x={350} y={81} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--ink)">
        EC2
      </text>

      {/* trilhos: ida em cima, volta embaixo */}
      <line x1={90} y1={66} x2={310} y2={66} stroke="var(--line)" strokeWidth={2} />
      <line x1={90} y1={98} x2={310} y2={98} stroke="var(--line)" strokeWidth={2} />
      <text x={142} y={52} fontSize={13.5} textAnchor="middle" fill="var(--muted)">
        {t.req}
      </text>
      <text x={258} y={117} fontSize={13.5} textAnchor="middle" fill="var(--muted)">
        {t.res}
      </text>

      {/* o firewall no meio */}
      <rect
        x={193}
        y={30}
        width={14}
        height={92}
        rx={4}
        fill={stateful ? "var(--lilac-soft)" : "var(--yellow-soft)"}
        stroke={stateful ? "var(--lilac)" : "var(--warn)"}
        strokeWidth={1.8}
      />

      {/* pacotes */}
      <circle className="sn-req" cx={98} cy={66} r={8} fill="var(--accent)" />
      <circle className={stateful ? "sn-res-ok" : "sn-res-block"} cx={302} cy={98} r={8} fill="var(--ok)" />

      <text x={200} y={142} fontSize={13} textAnchor="middle" fill="var(--muted)">
        {lane.rule}
      </text>
      <text
        className={stateful ? "sn-ok-text" : "sn-block-text"}
        x={200}
        y={165}
        fontSize={14}
        fontWeight={800}
        textAnchor="middle"
        fill={stateful ? "var(--ok)" : "var(--bad)"}
      >
        {lane.result}
      </text>
    </svg>
  );
}

export function StatefulStateless({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-5 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <Lane stateful t={t} />
      <div className="h-px bg-line" />
      <Lane stateful={false} t={t} />
    </figure>
  );
}
