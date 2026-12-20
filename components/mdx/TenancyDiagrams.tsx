import type { Locale } from "@/types/content";

/**
 * Desenhos de tenancy da EC2 (onde a instância roda fisicamente):
 *   <TenancyServidores /> → Compartilhado (default) · Dedicated Instance · Dedicated Host, lado a lado
 *   <TenancyReinicio />   → animação: ao parar e iniciar, a Dedicated Instance pode mudar de servidor;
 *                           no Dedicated Host com afinidade, ela volta no mesmo host
 * SVG puro com as cores do tema; animação em CSS (globals.css, classes ten-*).
 */

const TEXT = {
  pt: {
    server: "Servidor físico",
    you: "Você",
    clientB: "Cliente B",
    clientC: "Cliente C",
    hypervisor: "Hypervisor (Nitro)",
    free: "vaga",
    intro:
      "Um servidor físico roda várias instâncias (máquinas virtuais), separadas pelo hypervisor. Cada instância é sempre de um cliente só: ninguém divide a sua instância. O que a tenancy muda é quem pode ter instâncias no mesmo servidor que você.",
    youLegend: "Instância sua",
    otherLegend: "Instância de outro cliente",
    shared: ["Padrão (default)", "Você + outros clientes no mesmo servidor", "Cobrança por instância", "O mais barato"],
    dedInst: ["Dedicated Instance", "Só instâncias da sua conta no servidor", "Cobrança por instância", "A AWS escolhe o servidor e não mostra o hardware"],
    dedHost: ["Dedicated Host", "O servidor inteiro é seu", "Cobrança por host (cheio ou vazio)", "Você vê sockets e núcleos e escolhe onde cada instância roda"],
    hidden: "sockets? núcleos? 🙈",
    hostId: "h-0a1b2c",
    cores: "2 sockets · 48 núcleos",
    figure: "Desenho comparando instância padrão, Dedicated Instance e Dedicated Host",
    restartTitle: "O que acontece ao parar e iniciar?",
    rowInst: "Dedicated Instance",
    rowHost: "Dedicated Host + afinidade",
    srvA: "Servidor A",
    srvB: "Servidor B",
    stop: "parar → iniciar",
    instCaption: "Pode voltar em outro servidor (a AWS escolhe).",
    hostCaption: "Volta sempre no mesmo host: a licença presa ao servidor continua valendo.",
    figureRestart: "Animação: a Dedicated Instance muda de servidor ao reiniciar; no Dedicated Host ela fica no mesmo",
  },
  en: {
    server: "Physical server",
    you: "You",
    clientB: "Client B",
    clientC: "Client C",
    hypervisor: "Hypervisor (Nitro)",
    free: "free",
    intro:
      "A physical server runs several instances (virtual machines), kept apart by the hypervisor. Each instance always belongs to one customer: nobody shares your instance. What tenancy changes is who can have instances on the same server as you.",
    youLegend: "Your instance",
    otherLegend: "Another customer's instance",
    shared: ["Default (shared)", "You + other customers on the same server", "Billed per instance", "The cheapest"],
    dedInst: ["Dedicated Instance", "Only your account's instances on the server", "Billed per instance", "AWS picks the server and hides the hardware"],
    dedHost: ["Dedicated Host", "The whole server is yours", "Billed per host (full or empty)", "You see sockets and cores and choose where each instance runs"],
    hidden: "sockets? cores? 🙈",
    hostId: "h-0a1b2c",
    cores: "2 sockets · 48 cores",
    figure: "Drawing comparing default tenancy, Dedicated Instance and Dedicated Host",
    restartTitle: "What happens on stop and start?",
    rowInst: "Dedicated Instance",
    rowHost: "Dedicated Host + affinity",
    srvA: "Server A",
    srvB: "Server B",
    stop: "stop → start",
    instCaption: "It may come back on another server (AWS picks).",
    hostCaption: "It always comes back on the same host: a license tied to the server keeps working.",
    figureRestart: "Animation: the Dedicated Instance changes server on restart; on a Dedicated Host it stays",
  },
} as const;

const SERVER = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };
const YOU = { fill: "var(--lilac-soft)", stroke: "var(--lilac)", strokeWidth: 1.4 };
const OTHER = { fill: "var(--accent-soft)", stroke: "var(--accent)", strokeWidth: 1.4 };
const EMPTY = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.1, strokeDasharray: "4 4" };

type Slot = "you" | "b" | "c" | "empty";

/** Um servidor com 2 linhas × 3 vagas de instância e o hypervisor embaixo. */
function ServerSvg({ slots, t, top, bottom, hostMode }: {
  slots: Slot[];
  t: (typeof TEXT)[Locale];
  top: string;
  bottom?: string;
  hostMode?: boolean;
}) {
  const xs = [26, 100, 174];
  const ys = [70, 120];
  const label = { you: t.you, b: t.clientB, c: t.clientC, empty: t.free };
  const accent = hostMode ? "var(--lilac)" : "var(--muted)";
  return (
    <svg viewBox="0 0 260 262" className="w-full" aria-hidden>
      <rect x={14} y={14} width={232} height={208} rx={16} {...SERVER} strokeWidth={hostMode ? 2.6 : 1.4} stroke={accent} />
      <text x={130} y={38} fontSize={15} textAnchor="middle" fill="var(--muted)">
        {t.server}
      </text>
      {top && (
        <text x={130} y={58} fontSize={14} fontWeight={700} textAnchor="middle" fill={accent}>
          {top}
        </text>
      )}
      {ys.map((y, r) =>
        xs.map((x, c) => {
          const s = slots[r * 3 + c];
          const style = s === "you" ? YOU : s === "empty" ? EMPTY : OTHER;
          return (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width={60} height={40} rx={9} {...style} />
              <text
                x={x + 30}
                y={y + 25}
                fontSize={s === "empty" ? 12 : 12.5}
                fontWeight={s === "empty" ? 400 : 700}
                textAnchor="middle"
                fill={s === "you" ? "var(--lilac)" : s === "empty" ? "var(--muted)" : "var(--accent)"}
              >
                {label[s]}
              </text>
            </g>
          );
        }),
      )}
      <rect x={26} y={174} width={208} height={30} rx={8} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.1} />
      <text x={130} y={194} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--muted)">
        {t.hypervisor}
      </text>
      {bottom && (
        <text x={130} y={248} fontSize={14} fontWeight={700} textAnchor="middle" fill={accent}>
          {bottom}
        </text>
      )}
    </svg>
  );
}

function Legend({ you, other }: { you: string; other: string }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-muted">
      <span className="flex items-center gap-2">
        <svg width="22" height="16" aria-hidden>
          <rect x="1" y="1" width="20" height="14" rx="4" {...YOU} />
        </svg>
        {you}
      </span>
      <span className="flex items-center gap-2">
        <svg width="22" height="16" aria-hidden>
          <rect x="1" y="1" width="20" height="14" rx="4" {...OTHER} />
        </svg>
        {other}
      </span>
    </div>
  );
}

export function TenancyServidores({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const panels: { txt: readonly string[]; slots: Slot[]; top: string; bottom?: string; host?: boolean }[] = [
    { txt: t.shared, slots: ["you", "b", "c", "b", "you", "c"], top: "" },
    { txt: t.dedInst, slots: ["you", "you", "you", "you", "empty", "empty"], top: "", bottom: t.hidden },
    { txt: t.dedHost, slots: ["you", "you", "you", "you", "you", "empty"], top: t.hostId, bottom: t.cores, host: true },
  ];
  return (
    <figure aria-label={t.figure} className="@container flex flex-col gap-5 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <p className="mx-auto max-w-[60ch] text-center text-[15px] leading-relaxed">{t.intro}</p>
      <div className="grid gap-6 @lg:grid-cols-3 @lg:gap-3">
        {panels.map(({ txt, slots, top, bottom, host }) => (
          <div key={txt[0]} className="mx-auto flex w-full max-w-[260px] flex-col items-center gap-1.5 text-center @lg:max-w-[280px]">
            <p className="font-display text-lg font-extrabold">{txt[0]}</p>
            <ServerSvg slots={slots} t={t} top={top} bottom={bottom} hostMode={host} />
            <p className="font-semibold leading-snug">{txt[1]}</p>
            <p className="text-sm leading-snug text-muted">
              {txt[2]}
              <br />
              {txt[3]}
            </p>
          </div>
        ))}
      </div>
      <Legend you={t.youLegend} other={t.otherLegend} />
    </figure>
  );
}

/** Uma linha da animação: dois servidores e a instância (que anda ou só pisca). */
function RestartRow({ y, title, left, right, you, stop, moves }: {
  y: number;
  title: string;
  left: string;
  right: string;
  you: string;
  stop: string;
  moves: boolean;
}) {
  return (
    <g transform={`translate(0 ${y})`}>
      <text x={200} y={18} fontSize={17} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        {title}
      </text>
      <rect x={20} y={32} width={160} height={96} rx={14} {...SERVER} stroke={moves ? "var(--muted)" : "var(--lilac)"} strokeWidth={moves ? 1.4 : 2.4} />
      <rect x={220} y={32} width={160} height={96} rx={14} {...SERVER} />
      <text x={100} y={54} fontSize={14} textAnchor="middle" fill={moves ? "var(--muted)" : "var(--lilac)"} fontWeight={moves ? 400 : 700}>
        {left}
      </text>
      <text x={300} y={54} fontSize={14} textAnchor="middle" fill="var(--muted)">
        {right}
      </text>
      <text className="ten-stop" x={200} y={146} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--warn)">
        ⏻ {stop}
      </text>
      <g className={moves ? "ten-move" : "ten-blink"}>
        <rect x={60} y={68} width={80} height={44} rx={10} {...YOU} />
        <text x={100} y={95} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--lilac)">
          {you}
        </text>
      </g>
    </g>
  );
}

export function TenancyReinicio({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figureRestart} className="flex flex-col items-center gap-3 rounded-[26px] bg-surface p-4 text-center ring-[1.5px] ring-line sm:p-6">
      <p className="font-display text-lg font-extrabold">{t.restartTitle}</p>
      <div className="w-full max-w-[460px]">
        <svg viewBox="0 0 400 330" className="w-full" aria-hidden>
          <RestartRow y={0} title={t.rowInst} left={t.srvA} right={t.srvB} you={t.you} stop={t.stop} moves />
          <RestartRow y={172} title={t.rowHost} left={t.hostId} right="h-9z8y7x" you={t.you} stop={t.stop} moves={false} />
        </svg>
      </div>
      <figcaption className="flex max-w-[48ch] flex-col gap-1 text-sm leading-relaxed text-muted">
        <span>
          <b className="text-ink">{t.rowInst}:</b> {t.instCaption}
        </span>
        <span>
          <b className="text-ink">{t.rowHost}:</b> {t.hostCaption}
        </span>
      </figcaption>
    </figure>
  );
}
