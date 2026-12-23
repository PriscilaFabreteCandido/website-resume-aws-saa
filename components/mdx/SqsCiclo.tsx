import type { Locale } from "@/types/content";

/**
 * Animação do ciclo de uma mensagem no SQS: o produtor envia, o consumidor recebe,
 * a mensagem fica invisível na fila enquanto o visibility timeout corre, e só sai quando é apagada.
 * Uso no MDX: <SqsCiclo />. Animação só em CSS (.sqc-* em globals.css).
 */

const TEXT = {
  pt: {
    producer: "Produtor",
    queue: "Fila SQS",
    consumer: "Consumidor",
    send: "1 · envia",
    receive: "2 · recebe",
    del: "4 · apaga",
    hidden: "invisível",
    timer: "visibility timeout correndo",
    done: "✓ apagada da fila",
    steps: [
      "O produtor envia a mensagem, e a fila guarda.",
      "Um consumidor pede mensagens e recebe esta. Ela não sai da fila: fica invisível para os outros.",
      "Enquanto o visibility timeout corre, o consumidor processa.",
      "Terminou? O consumidor apaga a mensagem. Se não apagar a tempo, ela volta a ficar visível e outro consumidor pode pegar de novo.",
    ],
    figure: "Animação: o ciclo de uma mensagem no SQS, do envio até ser apagada",
  },
  en: {
    producer: "Producer",
    queue: "SQS queue",
    consumer: "Consumer",
    send: "1 · send",
    receive: "2 · receive",
    del: "4 · delete",
    hidden: "invisible",
    timer: "visibility timeout running",
    done: "✓ deleted from the queue",
    steps: [
      "The producer sends the message, and the queue stores it.",
      "A consumer asks for messages and gets this one. It stays in the queue, but invisible to others.",
      "While the visibility timeout runs, the consumer processes it.",
      "Done? The consumer deletes the message. If it doesn't delete it in time, the message becomes visible again and another consumer can take it.",
    ],
    figure: "Animation: the life of an SQS message, from send to delete",
  },
} as const;

const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };

function Envelope({ x, y, className, dashed }: { x: number; y: number; className?: string; dashed?: boolean }) {
  return (
    <g className={className}>
      <rect
        x={x}
        y={y}
        width={24}
        height={17}
        rx={3}
        fill={dashed ? "var(--surface)" : "var(--accent)"}
        stroke={dashed ? "var(--accent)" : "none"}
        strokeWidth={1.6}
        strokeDasharray={dashed ? "3 3" : undefined}
      />
      <path d={`M${x + 1} ${y + 2} L${x + 12} ${y + 10} L${x + 23} ${y + 2}`} fill="none" stroke={dashed ? "var(--accent)" : "var(--surface)"} strokeWidth={1.6} />
    </g>
  );
}

export function SqsCiclo({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 200" className="mx-auto w-full max-w-[560px]" aria-hidden>
        <rect x={6} y={56} width={84} height={66} rx={12} {...BOX} />
        <text x={48} y={113} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.producer}
        </text>

        <rect x={148} y={44} width={104} height={92} rx={14} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
        <text x={200} y={64} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.queue}
        </text>

        <rect x={310} y={56} width={84} height={66} rx={12} {...BOX} />
        <text x={352} y={113} fontSize={13.5} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.consumer}
        </text>

        {/* trilhos e rótulos dos passos */}
        <line x1={90} y1={89} x2={148} y2={89} stroke="var(--line)" strokeWidth={2} />
        <line x1={252} y1={89} x2={310} y2={89} stroke="var(--line)" strokeWidth={2} />
        <text x={119} y={40} fontSize={13} textAnchor="middle" fill="var(--muted)">
          {t.send}
        </text>
        <text x={281} y={40} fontSize={13} textAnchor="middle" fill="var(--muted)">
          {t.receive}
        </text>
        <path d="M352 122 V160 H200 V136" fill="none" stroke="var(--line)" strokeWidth={2} strokeDasharray="5 4" />
        <text x={276} y={178} fontSize={13} textAnchor="middle" fill="var(--muted)">
          {t.del}
        </text>

        {/* cópia invisível na fila + relógio do visibility timeout */}
        <g className="sqc-ghost">
          <Envelope x={188} y={80} dashed />
          <text x={200} y={112} fontSize={12} fontWeight={700} textAnchor="middle" fill="var(--accent)">
            {t.hidden}
          </text>
        </g>
        <rect className="sqc-timer" x={160} y={120} width={80} height={7} rx={3.5} fill="var(--warn)" />
        <text className="sqc-timer-text" x={200} y={196} fontSize={12.5} fontWeight={700} textAnchor="middle" fill="var(--warn)">
          {t.timer}
        </text>

        <Envelope x={70} y={80} className="sqc-env" />

        <text className="sqc-done" x={200} y={196} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ok)">
          {t.done}
        </text>
      </svg>
      <ol className="flex list-decimal flex-col gap-1.5 pl-6 text-[15px] leading-snug">
        {t.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </figure>
  );
}
