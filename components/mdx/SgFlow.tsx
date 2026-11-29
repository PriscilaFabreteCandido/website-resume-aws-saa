import { TopicIcon } from "@/components/icons";
import type { Dictionary } from "@/lib/i18n";

type Texts = Dictionary["mdx"]["sgFlow"];

/**
 * Animação “quem começa a conversa”: regras de entrada (alguém de fora abre a conexão com a EC2)
 * e regras de saída (a EC2 abre a conexão para fora). Nos dois casos a resposta volta sozinha (stateful).
 * Só CSS (classes .packet-go / .packet-back em globals.css), com prefers-reduced-motion respeitado.
 * Uso no MDX: <FluxoSG />
 */
export function SgFlow({ t }: { t: Texts }) {
  return (
    <figure aria-label={t.title} className="flex flex-col gap-3 rounded-[26px] bg-sunken p-3 sm:p-5">
      <Lane
        tone="in"
        title={t.inTitle}
        subtitle={t.inSubtitle}
        left={<Node icon={<Laptop />} label={t.you} />}
        right={<Node icon={<TopicIcon slug="ec2" size={26} />} label="EC2" shield />}
        go={t.inGo}
        back={t.back}
      />
      <Lane
        tone="out"
        title={t.outTitle}
        subtitle={t.outSubtitle}
        left={<Node icon={<TopicIcon slug="ec2" size={26} />} label="EC2" shield />}
        right={<Node icon={<Cloud />} label={t.internet} />}
        go={t.outGo}
        back={t.back}
      />
      <figcaption className="px-1 text-sm leading-relaxed text-muted">{t.caption}</figcaption>
    </figure>
  );
}

function Lane({
  tone,
  title,
  subtitle,
  left,
  right,
  go,
  back,
}: {
  tone: "in" | "out";
  title: string;
  subtitle: string;
  left: React.ReactNode;
  right: React.ReactNode;
  go: string;
  back: string;
}) {
  const color = tone === "in" ? "var(--accent)" : "var(--cta)";
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-surface px-4 py-4 sm:px-5">
      <div className="flex flex-col gap-0.5">
        <span className="font-display text-sm font-extrabold" style={{ color }}>
          {title}
        </span>
        <span className="text-sm text-muted">{subtitle}</span>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        {left}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {/* Ida: quem abre a conexão. É aqui que a regra do security group é conferida. */}
          <div className="flex flex-col gap-1">
            <div className="relative h-3">
              <span aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2" style={{ borderColor: color }} />
              <span aria-hidden className="packet-go absolute top-0 size-3 rounded-full shadow" style={{ background: color }} />
            </div>
            <span className="text-xs font-semibold leading-snug" style={{ color }}>
              → {go}
            </span>
          </div>
          {/* Volta: a resposta da mesma conexão passa sem regra (stateful). */}
          <div className="flex flex-col gap-1">
            <div className="relative h-3">
              <span aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-ok" />
              <span aria-hidden className="packet-back absolute top-0 size-3 rounded-full bg-ok shadow" />
            </div>
            <span className="text-xs font-semibold leading-snug text-ok">← {back}</span>
          </div>
        </div>
        {right}
      </div>
    </div>
  );
}

function Node({ icon, label, shield = false }: { icon: React.ReactNode; label: string; shield?: boolean }) {
  return (
    <div className="flex w-16 shrink-0 flex-col items-center gap-1 text-center sm:w-20">
      <span className="relative grid size-12 place-items-center rounded-2xl border-[1.5px] border-line bg-surface sm:size-14">
        {icon}
        {shield && (
          // O escudo é o security group: ele fica “fora” da instância, na interface de rede.
          <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-accent-soft" title="Security group">
            <TopicIcon slug="security" size={15} />
          </span>
        )}
      </span>
      <span className="text-[11px] font-bold leading-tight text-ink">{label}</span>
    </div>
  );
}

function Laptop() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1E3A5F" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="5" width="16" height="11" rx="2" fill="#FFFFFF" />
      <path d="M2 19h20" />
    </svg>
  );
}

function Cloud() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#1E3A5F" strokeWidth={1.8} strokeLinejoin="round" aria-hidden>
      <path d="M7 18a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6-1.4A4.2 4.2 0 0 1 17.5 18z" />
    </svg>
  );
}
