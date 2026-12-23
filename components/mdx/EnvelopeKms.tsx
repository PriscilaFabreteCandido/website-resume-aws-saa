import type { Locale } from "@/types/content";

/**
 * Animação da envelope encryption: o KMS entrega a data key em duas versões (aberta e criptografada);
 * a aplicação tranca o arquivo, joga fora a aberta e guarda a criptografada junto do arquivo.
 * Uso no MDX: <EnvelopeKms />. Animação só em CSS (.kms-* em globals.css).
 */

const TEXT = {
  pt: {
    app: "Aplicação",
    store: "S3 / disco",
    open: "aberta",
    closed: "criptografada",
    cap1: "1. O KMS entrega a data key em duas versões",
    cap2: "2. A chave aberta tranca o arquivo e é descartada",
    cap3: "3. Arquivo e chave criptografada ficam juntos",
    steps: [
      "A aplicação pede uma data key. O KMS devolve duas versões: uma aberta (amarela) e uma criptografada (lilás).",
      "A aplicação criptografa o arquivo com a chave aberta e a apaga da memória.",
      "Ela guarda o arquivo trancado junto da chave criptografada. Para abrir, pede ao KMS que descriptografe só a chave.",
    ],
    figure: "Animação: envelope encryption com o KMS, a aplicação e o armazenamento",
  },
  en: {
    app: "Application",
    store: "S3 / disk",
    open: "plaintext",
    closed: "encrypted",
    cap1: "1. KMS returns the data key in two versions",
    cap2: "2. The plaintext key locks the file and is discarded",
    cap3: "3. File and encrypted key are stored together",
    steps: [
      "The application asks for a data key. KMS returns two versions: plaintext (yellow) and encrypted (lilac).",
      "The application encrypts the file with the plaintext key and wipes it from memory.",
      "It stores the locked file next to the encrypted key. To open it, it asks KMS to decrypt only the key.",
    ],
    figure: "Animation: envelope encryption with KMS, the application and the storage",
  },
} as const;

const BOX = { fill: "var(--sunken)", stroke: "var(--muted)", strokeWidth: 1.4 };

function Key({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g stroke="var(--ink)" strokeWidth={1.6} strokeLinecap="round">
      <path d={`M${x + 6} ${y}H${x + 24}M${x + 18} ${y}v5M${x + 24} ${y}v5`} fill="none" />
      <circle cx={x} cy={y} r={7} fill={fill} />
    </g>
  );
}

export function EnvelopeKms({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-4 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 204" className="mx-auto w-full max-w-[560px]" aria-hidden>
        <line x1={106} y1={96} x2={150} y2={96} stroke="var(--line)" strokeWidth={2} />
        <line x1={250} y1={96} x2={294} y2={96} stroke="var(--line)" strokeWidth={2} />
        <rect x={6} y={14} width={100} height={150} rx={14} fill="var(--lilac-soft)" stroke="var(--lilac)" strokeWidth={1.6} />
        <rect x={150} y={14} width={100} height={150} rx={14} {...BOX} />
        <rect x={294} y={14} width={100} height={150} rx={14} {...BOX} />
        {[
          [56, "KMS"],
          [200, t.app],
          [344, t.store],
        ].map(([x, label]) => (
          <text key={label} x={x} y={36} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
            {label}
          </text>
        ))}

        {/* arquivo: aberto na aplicação, depois trancado e levado para o armazenamento */}
        <g className="kms-file">
          <rect x={184} y={116} width={32} height={38} rx={5} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.6} />
          <path d="M191 127h18M191 134h18M191 141h12" stroke="var(--muted)" strokeWidth={1.6} strokeLinecap="round" />
          <g className="kms-lock">
            <rect x={184} y={116} width={32} height={38} rx={5} fill="var(--ok-soft)" stroke="var(--ok)" strokeWidth={1.8} />
            <rect x={192} y={133} width={16} height={12} rx={3} fill="var(--ok)" />
            <path d="M195 133v-4a5 5 0 0 1 10 0v4" fill="none" stroke="var(--ok)" strokeWidth={2} />
          </g>
        </g>

        <g className="kms-open">
          <Key x={44} y={56} fill="var(--yellow-soft)" />
          <text x={56} y={76} fontSize={11.5} fontWeight={700} textAnchor="middle" fill="var(--ink)">
            {t.open}
          </text>
        </g>
        <g className="kms-closed">
          <Key x={44} y={90} fill="var(--lilac)" />
          <text x={56} y={109} fontSize={11.5} fontWeight={700} textAnchor="middle" fill="var(--ink)">
            {t.closed}
          </text>
        </g>

        {[t.cap1, t.cap2, t.cap3].map((cap, i) => (
          <text key={cap} className={`kms-cap${i + 1}`} x={200} y={192} fontSize={13.5} fontWeight={700} textAnchor="middle" fill="var(--ink)">
            {cap}
          </text>
        ))}
      </svg>
      <ol className="flex list-decimal flex-col gap-1.5 pl-6 text-[15px] leading-snug">
        {t.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </figure>
  );
}
