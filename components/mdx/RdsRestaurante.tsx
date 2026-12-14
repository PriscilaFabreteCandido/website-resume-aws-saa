"use client";

import { useState } from "react";
import type { Locale } from "@/types/content";

/**
 * <RdsRestaurante /> → "vídeo" da analogia do restaurante (RDS e Aurora), em 4 cenas de 7s:
 *   1. o cozinheiro principal (banco primário) atende todos os pedidos
 *   2. o atendente (read replica) responde só as consultas de leitura
 *   3. o principal passa mal e o reserva (standby do Multi-AZ) assume
 *   4. a cozinha de testes (banco de dev) nasce da despensa (backup), sem tocar na cozinha principal
 * A animação é só CSS (classes .rv-* em globals.css). O React só pausa e recomeça.
 * Com prefers-reduced-motion, mostra tudo parado e as 4 legendas em lista.
 */

const TEXT = {
  pt: {
    figure: "Animação: a analogia do restaurante para Multi-AZ, read replica e banco de dev",
    write: "pedido (grava)",
    read: "consulta (lê)",
    primary: ["Cozinheiro principal", "banco primário", "grava e lê"],
    replica: ["Atendente", "read replica", "só lê, não cozinha"],
    standby: ["Cozinheiro reserva", "standby (Multi-AZ)", "só espera", "assumiu ✓"],
    sick: "✕ passou mal",
    pantry: ["Despensa", "backup / snapshot"],
    test: ["Cozinha de testes", "banco de dev"],
    restore: "restore",
    calm: ["✓ A cozinha principal", "nem percebe"],
    scene: "Cena",
    of: "de",
    captions: [
      "O cozinheiro principal (banco primário) recebe todos os pedidos: os que gravam e os que só leem.",
      "O atendente (read replica) responde quem só quer consultar. Ele não cozinha: não aceita escrita. O principal fica mais leve.",
      "O principal passa mal e o cozinheiro reserva (standby do Multi-AZ) assume. Antes disso, o reserva não ajudava em nada.",
      "A cozinha de testes (banco de dev) é montada com a despensa (backup). A cozinha principal continua trabalhando sem ser atrapalhada.",
    ],
    pause: "Pausar",
    play: "Continuar",
    restart: "Recomeçar",
  },
  en: {
    figure: "Animation: the restaurant analogy for Multi-AZ, read replicas and the dev database",
    write: "order (write)",
    read: "query (read)",
    primary: ["Head chef", "primary database", "writes and reads"],
    replica: ["Waiter", "read replica", "reads only, no cooking"],
    standby: ["Backup chef", "standby (Multi-AZ)", "just waits", "took over ✓"],
    sick: "✕ got sick",
    pantry: ["Pantry", "backup / snapshot"],
    test: ["Test kitchen", "dev database"],
    restore: "restore",
    calm: ["✓ The main kitchen", "doesn't even notice"],
    scene: "Scene",
    of: "of",
    captions: [
      "The head chef (primary database) takes every order: the ones that write and the ones that only read.",
      "The waiter (read replica) answers anyone who only wants to look something up. He doesn't cook: no writes. The head chef gets lighter.",
      "The head chef gets sick and the backup chef (Multi-AZ standby) takes over. Before that, the backup chef helped with nothing.",
      "The test kitchen (dev database) is stocked from the pantry (backup). The main kitchen keeps working, undisturbed.",
    ],
    pause: "Pause",
    play: "Resume",
    restart: "Restart",
  },
} as const;

const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };

function Card({ x, y, lines, h = 86 }: { x: number; y: number; lines: readonly string[]; h?: number }) {
  return (
    <>
      <rect x={x} y={y} width={182} height={h} rx={12} {...BOX} />
      <text x={x + 91} y={y + 27} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        {lines[0]}
      </text>
      <text x={x + 91} y={y + 49} fontSize={14} textAnchor="middle" fill="var(--muted)">
        {lines[1]}
      </text>
    </>
  );
}

export function RdsRestaurante({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);

  return (
    <figure aria-label={t.figure} className={`rv flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6 ${paused ? "rv-paused" : ""}`}>
      <div key={run} className="flex flex-col gap-4">
        <svg viewBox="0 0 400 400" className="mx-auto w-full max-w-[520px]" aria-hidden>
          {/* clientes e legenda das bolinhas */}
          <rect x={10} y={10} width={380} height={46} rx={12} fill="var(--accent-soft)" />
          <circle cx={36} cy={33} r={7} fill="var(--bad)" />
          <text x={50} y={38} fontSize={14} fill="var(--ink)">
            {t.write}
          </text>
          <circle cx={222} cy={33} r={7} fill="var(--accent)" />
          <text x={236} y={38} fontSize={14} fill="var(--ink)">
            {t.read}
          </text>

          {/* cozinheiro principal: passa mal na cena 3 */}
          <g className="rv-primary">
            <Card x={8} y={96} lines={t.primary} />
            <text x={99} y={168} fontSize={14} textAnchor="middle" fill="var(--muted)">
              {t.primary[2]}
            </text>
            <rect className="rv-sick" x={8} y={96} width={182} height={86} rx={12} fill="var(--bad-soft)" stroke="var(--bad)" strokeWidth={2} opacity={0} />
            <text className="rv-sick" x={99} y={145} fontSize={17} fontWeight={800} textAnchor="middle" fill="var(--bad)" opacity={0}>
              {t.sick}
            </text>
          </g>

          {/* atendente (read replica): aparece na cena 2 */}
          <g className="rv-replica rv-static" opacity={0}>
            <Card x={210} y={96} lines={t.replica} />
            <text x={301} y={168} fontSize={14} textAnchor="middle" fill="var(--muted)">
              {t.replica[2]}
            </text>
          </g>

          {/* cozinheiro reserva (standby): sobe para o lugar do principal na cena 3 */}
          <g className="rv-standby">
            <rect x={8} y={214} width={182} height={86} rx={12} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.4} strokeDasharray="6 5" />
            <text x={99} y={241} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
              {t.standby[0]}
            </text>
            <text x={99} y={263} fontSize={14} textAnchor="middle" fill="var(--muted)">
              {t.standby[1]}
            </text>
            <text className="rv-wait" x={99} y={286} fontSize={14} textAnchor="middle" fill="var(--muted)">
              {t.standby[2]}
            </text>
            <text className="rv-took" x={99} y={286} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ok)" opacity={0}>
              {t.standby[3]}
            </text>
          </g>

          {/* cena 4: despensa → cozinha de testes */}
          <g className="rv-dev rv-static" opacity={0}>
            <Card x={210} y={214} lines={t.pantry} h={70} />
            <line x1={301} y1={284} x2={301} y2={318} stroke="var(--ok)" strokeWidth={2.5} />
            <path d="M294.5 311 L301 320 L307.5 311" fill="none" stroke="var(--ok)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            <text x={310} y={306} fontSize={13} fontWeight={700} fill="var(--ok)">
              {t.restore}
            </text>
            <rect x={210} y={322} width={182} height={70} rx={12} fill="var(--yellow-soft)" stroke="var(--warn)" strokeWidth={1.6} />
            <text x={301} y={350} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
              {t.test[0]}
            </text>
            <text x={301} y={372} fontSize={14} textAnchor="middle" fill="var(--muted)">
              {t.test[1]}
            </text>
            <text x={99} y={348} fontSize={15} fontWeight={800} textAnchor="middle" fill="var(--ok)">
              {t.calm[0]}
            </text>
            <text x={99} y={368} fontSize={15} fontWeight={800} textAnchor="middle" fill="var(--ok)">
              {t.calm[1]}
            </text>
          </g>

          {/* pedidos descendo: cena 1 e depois do failover (tudo vai para o principal) */}
          <g className="rv-flow-all" opacity={0}>
            <circle className="rv-dot" cx={75} cy={64} r={7} fill="var(--bad)" />
            <circle className="rv-dot rv-dot-late" cx={130} cy={64} r={7} fill="var(--accent)" />
          </g>
          {/* cena 2: leitura vai para o atendente, escrita para o principal */}
          <g className="rv-flow-split" opacity={0}>
            <circle className="rv-dot" cx={102} cy={64} r={7} fill="var(--bad)" />
            <circle className="rv-dot rv-dot-late" cx={297} cy={64} r={7} fill="var(--accent)" />
            <circle className="rv-dot" cx={330} cy={64} r={7} fill="var(--accent)" />
          </g>
        </svg>

        {/* legendas: uma por cena, no mesmo lugar */}
        <div className="rv-caps mx-auto grid w-full max-w-[60ch]">
          {t.captions.map((c, i) => (
            <p key={i} className={`rv-cap rv-cap-${i + 1} text-[15px] leading-snug`}>
              <strong className="font-display font-extrabold text-accent">
                {t.scene} {i + 1} {t.of} 4 ·{" "}
              </strong>
              {c}
            </p>
          ))}
        </div>

        <div className="rv-controls flex flex-col gap-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sunken">
            <div className="rv-bar h-full rounded-full bg-accent" />
          </div>
          <div className="flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="inline-flex h-11 items-center rounded-full border-[1.5px] border-line bg-surface px-5 font-display text-sm font-extrabold text-ink"
            >
              {paused ? `▶ ${t.play}` : `❚❚ ${t.pause}`}
            </button>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                setRun((r) => r + 1);
              }}
              className="inline-flex h-11 items-center rounded-full border-[1.5px] border-line bg-surface px-5 font-display text-sm font-extrabold text-ink"
            >
              ↺ {t.restart}
            </button>
          </div>
        </div>
      </div>
    </figure>
  );
}
