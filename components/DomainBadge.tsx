import { tones } from "@/lib/tones";
import type { Group, Locale } from "@/types/content";

/**
 * Selo do domínio da prova (Segurança, Resiliência, Performance, Custo) num conceito da SAA-C03.
 * Os grupos da trilha são serviços; o selo mostra de qual domínio oficial é cada conceito.
 */
export function DomainBadge({ domain, lang, size = "sm" }: { domain: Group | undefined; lang: Locale; size?: "sm" | "md" }) {
  if (!domain) return null;
  const tone = tones[domain.tone];
  return (
    <span
      title={domain.longName?.[lang] ?? domain.name[lang]}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-display font-extrabold text-[#1e3a5f] ${
        size === "md" ? "px-3.5 py-1 text-xs uppercase tracking-[0.08em]" : "px-2.5 py-0.5 text-[11px]"
      }`}
      style={{ background: tone.soft }}
    >
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: tone.strong }} />
      {domain.name[lang]}
    </span>
  );
}
