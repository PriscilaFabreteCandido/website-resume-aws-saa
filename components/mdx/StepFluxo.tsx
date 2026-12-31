import type { Locale } from "@/types/content";

/**
 * Animação de um fluxo do Step Functions: a primeira etapa passa, a segunda falha e é repetida,
 * a terceira espera uma aprovação e a última conclui.
 * Uso no MDX: <StepFluxo />. Animação só em CSS (.sf-* em globals.css).
 */

const TEXT = {
  pt: {
    boxes: ["Estoque", "Pagamento", "Aprovação", "Envio"],
    caps: [
      "1. Reserva o estoque",
      "2. O pagamento falhou: o Retry tenta de novo",
      "3. Espera a aprovação, sem pagar pela espera",
      "4. Aprovado: envia o pedido e termina",
    ],
    note: "Vermelho = falhou, amarelo = esperando, verde = pronto. O fluxo cuida da ordem, da repetição e da espera. Cada função só faz a sua parte.",
    figure: "Animação: um pedido passa por quatro etapas no Step Functions, com uma falha repetida e uma espera por aprovação",
  },
  en: {
    boxes: ["Stock", "Payment", "Approval", "Shipping"],
    caps: [
      "1. Reserves the stock",
      "2. Payment failed: Retry tries again",
      "3. Waits for approval, at no cost while waiting",
      "4. Approved: ships the order and finishes",
    ],
    note: "Red = failed, yellow = waiting, green = done. The workflow handles order, retries and waiting. Each function only does its own part.",
    figure: "Animation: an order goes through four Step Functions steps, with one retried failure and one approval wait",
  },
} as const;

const Y = 24;
const W = 86;
const H = 64;

export function StepFluxo({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const x = (i: number) => 4 + i * 102;
  const mid = (i: number) => x(i) + W / 2;
  const box = (i: number, className: string, fill: string, stroke: string) => (
    <rect className={className} x={x(i)} y={Y} width={W} height={H} rx={14} fill={fill} stroke={stroke} strokeWidth={2} />
  );
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 132" className="mx-auto w-full max-w-[560px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <line key={i} x1={x(i) + W} y1={Y + H / 2} x2={x(i + 1)} y2={Y + H / 2} stroke="var(--muted)" strokeWidth={2} />
        ))}
        {t.boxes.map((name, i) => (
          <rect key={name} x={x(i)} y={Y} width={W} height={H} rx={14} fill="var(--sunken)" stroke="var(--line)" strokeWidth={2} />
        ))}
        {box(1, "sf-fail", "var(--bad-soft)", "var(--bad)")}
        {box(2, "sf-wait", "var(--yellow-soft)", "var(--warn)")}
        {t.boxes.map((name, i) => (
          <g key={name} className={`sf-ok${i + 1}`}>
            {box(i, "", "var(--ok-soft)", "var(--ok)")}
            <path d={`M${mid(i) - 7} ${Y + 46}l5 5l9 -10`} fill="none" stroke="var(--ok)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}
        <path className="sf-fail" d={`M${mid(1) - 6} ${Y + 41}l12 12m0 -12l-12 12`} stroke="var(--bad)" strokeWidth={3} strokeLinecap="round" />
        <g className="sf-wait" stroke="var(--warn)" strokeWidth={2.4} strokeLinecap="round" fill="none">
          <circle cx={mid(2)} cy={Y + 47} r={8} />
          <path d={`M${mid(2)} ${Y + 42}v5h4`} />
        </g>
        {t.boxes.map((name, i) => (
          <text key={name} x={mid(i)} y={Y + 25} fontSize={13.5} fontWeight={800} textAnchor="middle" fill="var(--ink)">
            {name}
          </text>
        ))}
        {t.caps.map((cap, i) => (
          <text key={cap} className={`sf-cap${i + 1}`} x={200} y={120} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--ink)">
            {cap}
          </text>
        ))}
      </svg>
      <figcaption className="text-[15px] leading-snug">{t.note}</figcaption>
    </figure>
  );
}
