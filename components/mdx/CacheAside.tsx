import type { Locale } from "@/types/content";

/**
 * Animação do cache-aside (lazy loading): na 1ª leitura o cache não tem o dado (miss),
 * a aplicação busca no banco e guarda no cache; na 2ª leitura o cache responde (hit) e o banco nem é tocado.
 * Uso no MDX: <CacheAside />. Animação só em CSS (.ca-* em globals.css).
 */

const TEXT = {
  pt: {
    app: "Aplicação",
    cache: "ElastiCache",
    db: "Banco (RDS)",
    miss: "✕ miss",
    hit: "✓ hit",
    cap1: "1ª leitura: miss → busca no banco → guarda no cache",
    cap2: "2ª leitura: hit, o banco nem é tocado",
    steps: [
      "A aplicação procura o dado no cache. Na primeira vez ele não está lá (cache miss).",
      "Ela busca no banco e grava a resposta no cache, com um TTL (prazo de validade).",
      "Na próxima leitura, o cache responde em microssegundos (cache hit). O banco fica livre.",
    ],
    figure: "Animação: cache miss na primeira leitura e cache hit na segunda",
  },
  en: {
    app: "Application",
    cache: "ElastiCache",
    db: "Database (RDS)",
    miss: "✕ miss",
    hit: "✓ hit",
    cap1: "1st read: miss → read the database → store in the cache",
    cap2: "2nd read: hit, the database isn't touched",
    steps: [
      "The application looks for the data in the cache. The first time, it isn't there (cache miss).",
      "It reads the database and writes the answer to the cache, with a TTL (expiry).",
      "On the next read, the cache answers in microseconds (cache hit). The database stays free.",
    ],
    figure: "Animation: a cache miss on the first read and a cache hit on the second",
  },
} as const;

const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };

export function CacheAside({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 236" className="mx-auto w-full max-w-[560px]" aria-hidden>
        <rect x={6} y={78} width={92} height={60} rx={12} {...BOX} />
        <text x={52} y={113} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.app}
        </text>

        <rect x={282} y={14} width={112} height={60} rx={12} fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth={1.6} />
        <text x={338} y={49} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
          {t.cache}
        </text>

        <rect x={282} y={142} width={112} height={60} rx={12} {...BOX} />
        <text x={338} y={177} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.db}
        </text>

        <line x1={98} y1={100} x2={282} y2={48} stroke="var(--line)" strokeWidth={2} />
        <line x1={98} y1={116} x2={282} y2={168} stroke="var(--line)" strokeWidth={2} />

        <text className="ca-miss" x={338} y={92} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--bad)">
          {t.miss}
        </text>
        <text className="ca-hit" x={338} y={92} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ok)">
          {t.hit}
        </text>

        {/* pedidos (azul), resposta (verde) e gravação no cache (lilás) */}
        <circle className="ca-q1" cx={104} cy={98} r={7} fill="var(--accent)" />
        <circle className="ca-q2" cx={104} cy={118} r={7} fill="var(--accent)" />
        <circle className="ca-r2" cx={276} cy={166} r={7} fill="var(--ok)" />
        <circle className="ca-w" cx={104} cy={98} r={7} fill="var(--lilac)" />
        <circle className="ca-q3" cx={104} cy={98} r={7} fill="var(--accent)" />
        <circle className="ca-r3" cx={276} cy={50} r={7} fill="var(--ok)" />

        <text className="ca-cap1" x={200} y={228} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--ink)">
          {t.cap1}
        </text>
        <text className="ca-cap2" x={200} y={228} fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--ok)">
          {t.cap2}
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
