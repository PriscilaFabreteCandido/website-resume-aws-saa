import type { Locale } from "@/types/content";

/**
 * “Onde fica a chave” nos 4 tipos de criptografia do S3: um mini desenho por tipo
 * (App → S3, com a chave e o cadeado no lugar certo) e, embaixo, quem criptografa e onde a chave fica.
 * O SSE-C vem destacado (é o que mais confunde). Uso no MDX: <S3Chaves />.
 */

type Kind = "sse-s3" | "sse-kms" | "sse-c" | "client";

const TEXT = {
  pt: {
    who: "Quem criptografa",
    key: "Onde fica a chave",
    trap: "o que mais confunde",
    yourKey: "sua chave",
    figure: "Desenho: onde fica a chave em cada tipo de criptografia do S3",
    cards: {
      "sse-s3": ["SSE-S3", "O S3", "Na AWS, gerenciada pelo S3. Você não vê nem controla."],
      "sse-kms": ["SSE-KMS", "O S3", "No AWS KMS: você controla quem usa (key policy) e audita (CloudTrail)."],
      "sse-c": ["SSE-C", "O S3", "Com a empresa. Vai em cada requisição (HTTPS); o S3 usa e descarta."],
      client: ["Client-side", "A sua aplicação, antes de enviar", "Com você. O S3 só guarda o arquivo já trancado."],
    },
  },
  en: {
    who: "Who encrypts",
    key: "Where the key lives",
    trap: "the most confusing one",
    yourKey: "your key",
    figure: "Drawing: where the key lives in each S3 encryption type",
    cards: {
      "sse-s3": ["SSE-S3", "S3", "In AWS, managed by S3. You don't see or control it."],
      "sse-kms": ["SSE-KMS", "S3", "In AWS KMS: you control who uses it (key policy) and audit it (CloudTrail)."],
      "sse-c": ["SSE-C", "S3", "With the company. Sent with every request (HTTPS); S3 uses it and discards it."],
      client: ["Client-side", "Your application, before sending", "With you. S3 only stores the already-locked file."],
    },
  },
} as const;

const KINDS: Kind[] = ["sse-s3", "sse-kms", "sse-c", "client"];

/** Chave desenhada (argola + haste + dentes), com o canto esquerdo em (x, y). */
function Key({ x, y, color = "var(--warn)" }: { x: number; y: number; color?: string }) {
  return (
    <g stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round">
      <circle cx={x + 7} cy={y} r={6} />
      <path d={`M${x + 13} ${y} H${x + 30} M${x + 24} ${y} V${y + 6} M${x + 29} ${y} V${y + 5}`} />
    </g>
  );
}

/** Cadeado pequeno com o canto esquerdo em (x, y). */
function Lock({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x + 3} ${y + 7} V${y + 4} a5 5 0 0 1 10 0 V${y + 7}`} fill="none" stroke="var(--ink)" strokeWidth={2} />
      <rect x={x} y={y + 7} width={16} height={12} rx={2.5} fill="var(--ink)" />
    </g>
  );
}

function Mini({ kind, yourKey }: { kind: Kind; yourKey: string }) {
  const s3Locks = kind !== "client";
  return (
    <svg viewBox="0 0 200 150" className="w-full" aria-hidden>
      {/* App → S3 */}
      <rect x={6} y={30} width={64} height={52} rx={10} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.4} />
      <text x={38} y={61} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        App
      </text>
      <rect x={130} y={30} width={64} height={52} rx={10} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.4} />
      <text x={162} y={61} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        S3
      </text>
      <path d="M72 56 H124 M117 50 L124 56 L117 62" fill="none" stroke="var(--muted)" strokeWidth={2} />

      {/* arquivo indo para o S3 (trancado no client-side) */}
      <rect x={88} y={44} width={18} height={24} rx={3} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.6} />
      {kind === "client" && <Lock x={89} y={20} />}

      {/* onde a criptografia acontece no server-side: cadeado no S3 */}
      {s3Locks && <Lock x={182} y={14} />}

      {/* onde a chave fica */}
      {kind === "sse-s3" && <Key x={147} y={104} />}
      {kind === "sse-kms" && (
        <>
          <line x1={162} y1={82} x2={162} y2={102} stroke="var(--lilac)" strokeWidth={2} strokeDasharray="4 3" />
          <rect x={110} y={102} width={88} height={40} rx={9} fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth={1.4} />
          <text x={118} y={128} fontSize={15} fontWeight={800} fill="var(--ink)">
            KMS
          </text>
          <Key x={160} y={122} />
        </>
      )}
      {(kind === "sse-c" || kind === "client") && (
        <>
          <Key x={22} y={104} />
          <text x={38} y={138} fontSize={16} fontWeight={700} textAnchor="middle" fill="var(--muted)">
            {yourKey}
          </text>
        </>
      )}
      {kind === "sse-c" && (
        <>
          {/* a chave viaja junto com a requisição */}
          <path d="M56 104 C 90 104, 100 92, 112 80" fill="none" stroke="var(--warn)" strokeWidth={1.6} strokeDasharray="4 3" />
          <Key x={100} y={84} />
        </>
      )}
    </svg>
  );
}

export function S3Chaves({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="@container rounded-[26px] bg-surface p-3 ring-[1.5px] ring-line sm:p-5">
      <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
        {KINDS.map((k) => {
          const [name, who, key] = t.cards[k];
          const trap = k === "sse-c";
          return (
            <div key={k} className={`flex flex-col gap-2 rounded-2xl p-3 ${trap ? "bg-yellow-soft ring-2 ring-warn" : "bg-sunken"}`}>
              <p className="font-display text-base font-extrabold leading-tight">
                {name}
                {trap && <span className="ml-1.5 align-middle text-[11px] font-bold uppercase tracking-wide text-warn">{t.trap}</span>}
              </p>
              <Mini kind={k} yourKey={t.yourKey} />
              <p className="text-[13px] leading-snug">
                <span className="block font-bold text-muted">{t.who}</span>
                {who}
              </p>
              <p className="text-[13px] leading-snug">
                <span className="block font-bold text-muted">{t.key}</span>
                {key}
              </p>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
