import Link from "next/link";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { Mermaid } from "@/components/mdx/Mermaid";
import { EniDuasRedes, EniFailover } from "@/components/mdx/EniDiagrams";
import { PartitionFalha, PlacementGroups } from "@/components/mdx/PlacementGroups";
import { ResponsiveTable } from "@/components/mdx/ResponsiveTable";
import { RdsRestaurante } from "@/components/mdx/RdsRestaurante";
import { S3Chaves } from "@/components/mdx/S3Chaves";
import { S3Lifecycle } from "@/components/mdx/S3Lifecycle";
import { EfsClasses, EfsMultiAz } from "@/components/mdx/EfsDiagrams";
import { EbsVsEfs } from "@/components/mdx/EbsVsEfs";
import { CacheAside } from "@/components/mdx/CacheAside";
import { DrEstrategias } from "@/components/mdx/DrEstrategias";
import { EnvelopeKms } from "@/components/mdx/EnvelopeKms";
import { GaRede } from "@/components/mdx/GaRede";
import { SqsCiclo } from "@/components/mdx/SqsCiclo";
import { StepFluxo } from "@/components/mdx/StepFluxo";
import { StatefulStateless } from "@/components/mdx/StatefulStateless";
import { VpcArquitetura } from "@/components/mdx/VpcArquitetura";
import { SgFlow } from "@/components/mdx/SgFlow";
import { TenancyReinicio, TenancyServidores } from "@/components/mdx/TenancyDiagrams";
import { PredioAnalogia, ServidorFatias } from "@/components/mdx/ServidorFatias";
import { Term } from "@/components/Term";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/content";

/**
 * Componentes disponíveis dentro dos arquivos .mdx:
 *   <Definicao>, <Analogia>, <Atencao>, <Dica>, <Comparacao titulo="...">,
 *   <QuandoUsar> com <Usar> e <Evitar>, <Resumo>
 * e blocos de código ```mermaid viram diagramas. Com ```mermaid-pt e ```mermaid-en
 * cada bloco só aparece no idioma da página (o diagrama troca de idioma mesmo
 * quando o texto do conceito ainda não tem tradução).
 */

function Label({ children, className }: { children: ReactNode; className: string }) {
  return <span className={`font-display text-xs font-extrabold uppercase tracking-[0.12em] ${className}`}>{children}</span>;
}

function Bubble({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full bg-surface font-display text-xl font-extrabold ${className}`}>
      {children}
    </span>
  );
}

export function getMdxComponents(dict: Dictionary, lang: Locale): MDXComponents {
  const t = dict.mdx;

  return {
    // Animação de regras de entrada vs saída do security group (sem atributos).
    FluxoSG: () => <SgFlow t={t.sgFlow} />,

    // Desenhos dos placement groups da EC2 (racks e instâncias).
    PlacementGroups: () => <PlacementGroups lang={lang} />,
    PartitionFalha: () => <PartitionFalha lang={lang} />,

    // Tenancy: compartilhado vs Dedicated Instance vs Dedicated Host (e o que acontece ao reiniciar).
    TenancyServidores: () => <TenancyServidores lang={lang} />,
    TenancyReinicio: () => <TenancyReinicio lang={lang} />,
    // Um servidor físico fatiado em instâncias (animado) e a analogia do prédio.
    ServidorFatias: () => <ServidorFatias lang={lang} />,
    PredioAnalogia: () => <PredioAnalogia lang={lang} />,

    // ENI: animação do failover e desenho com duas ENIs.
    EniFailover: () => <EniFailover lang={lang} />,
    EniDuasRedes: () => <EniDuasRedes lang={lang} />,

    // Desenhos e animações de VPC e S3.
    StatefulStateless: () => <StatefulStateless lang={lang} />,
    // SQS: ciclo da mensagem (envia, recebe, fica invisível, apaga), animado.
    SqsCiclo: () => <SqsCiclo lang={lang} />,
    // ElastiCache: cache miss → banco → grava; depois cache hit (animado).
    CacheAside: () => <CacheAside lang={lang} />,
    // Global Accelerator: internet pública (muitos saltos) vs edge + rede da AWS (animado).
    GaRede: () => <GaRede lang={lang} />,
    // KMS: envelope encryption (animado).
    StepFluxo: () => <StepFluxo lang={lang} />,
    DrEstrategias: () => <DrEstrategias lang={lang} />,
    EnvelopeKms: () => <EnvelopeKms lang={lang} />,
    VpcArquitetura: () => <VpcArquitetura lang={lang} />,
    S3Chaves: () => <S3Chaves lang={lang} />,
    S3Lifecycle: () => <S3Lifecycle lang={lang} />,
    EfsMultiAz: () => <EfsMultiAz lang={lang} />,
    EfsClasses: () => <EfsClasses lang={lang} />,
    // EBS vs EFS: a outra AZ tenta ler o arquivo gravado (animado).
    EbsVsEfs: () => <EbsVsEfs lang={lang} />,

    // RDS e Aurora: "vídeo" da analogia do restaurante (Multi-AZ, read replica, banco de dev).
    RdsRestaurante: () => <RdsRestaurante lang={lang} />,

    // Termos do glossário (marcados pelo lib/rehype-glossary): balão com o que é a sigla.
    abbr: ({ children, ...props }: { children?: ReactNode; "data-term"?: string }) =>
      props["data-term"] ? <Term term={props["data-term"]}>{children}</Term> : <abbr>{children}</abbr>,

    // Tabelas do Markdown: no celular cada linha vira um cartão “coluna: valor”.
    table: ({ children }: { children?: ReactNode }) => <ResponsiveTable>{children}</ResponsiveTable>,

    Definicao: ({ children }: { children: ReactNode }) => (
      <div className="callout flex flex-col gap-2 rounded-[26px] bg-accent-soft px-6 py-5 text-[19px] leading-relaxed">
        <Label className="text-accent">{t.definition}</Label>
        <div className="callout">{children}</div>
      </div>
    ),

    Analogia: ({ children }: { children: ReactNode }) => (
      <div className="flex gap-4 rounded-3xl bg-yellow-soft px-6 py-5">
        <Bubble className="text-warn">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="#FFE39A" stroke="#1E3A5F" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z" />
            <path d="M9.5 19h5M10.5 21.5h3" fill="none" />
          </svg>
        </Bubble>
        <div className="callout flex flex-col gap-1 text-base leading-relaxed">
          <Label className="text-warn">{t.analogy}</Label>
          {children}
        </div>
      </div>
    ),

    Atencao: ({ children }: { children: ReactNode }) => (
      <div className="flex gap-4 rounded-3xl bg-warn-soft px-6 py-5">
        <Bubble className="text-warn">!</Bubble>
        <div className="callout flex flex-col gap-1 text-base leading-relaxed">
          <Label className="text-warn">{t.warning}</Label>
          {children}
        </div>
      </div>
    ),

    Dica: ({ children }: { children: ReactNode }) => (
      <div className="flex gap-4 rounded-3xl bg-lilac-soft px-6 py-5">
        <Bubble className="">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#E5DDFB" stroke="#1E3A5F" strokeWidth={1.8} strokeLinejoin="round">
            <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />
          </svg>
        </Bubble>
        <div className="callout flex flex-col gap-1 text-base leading-relaxed">
          <Label className="text-lilac">{t.tip}</Label>
          {children}
        </div>
      </div>
    ),

    Comparacao: ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
      <figure className="overflow-x-auto rounded-3xl border-[1.5px] border-line">
        {titulo && <figcaption className="px-5 pb-2 pt-4 text-sm text-muted">{titulo}</figcaption>}
        {children}
      </figure>
    ),

    QuandoUsar: ({ children }: { children: ReactNode }) => (
      <div className="grid gap-3.5 sm:grid-cols-2">{children}</div>
    ),
    Usar: ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
      <div className="callout rounded-3xl bg-ok-soft px-6 py-5 text-base">
        <p className="font-display text-[15px] font-extrabold text-ok">✓ {titulo ?? t.use}</p>
        {children}
      </div>
    ),
    Evitar: ({ titulo, children }: { titulo?: string; children: ReactNode }) => (
      <div className="callout rounded-3xl bg-bad-soft px-6 py-5 text-base">
        <p className="font-display text-[15px] font-extrabold text-bad">✕ {titulo ?? t.avoid}</p>
        {children}
      </div>
    ),

    Resumo: ({ children }: { children: ReactNode }) => (
      <p className="font-display text-[23px] font-extrabold leading-[1.6]">
        <span className="px-0.5 [background:linear-gradient(transparent_58%,var(--mark)_58%)] [box-decoration-break:clone]">
          {children}
        </span>
      </p>
    ),

    // ```mermaid vira diagrama; os outros blocos de código continuam como código.
    pre: ({ children, ...rest }: { children?: ReactNode }) => {
      if (isValidElement(children)) {
        const code = children as ReactElement<{ className?: string; children?: ReactNode }>;
        const m = /language-mermaid(?:-(pt|en))?\b/.exec(code.props.className ?? "");
        if (m) {
          if (m[1] && m[1] !== lang) return null; // diagrama do outro idioma
          return <Mermaid chart={String(code.props.children ?? "").trim()} loading={t.diagramLoading} error={t.diagramError} />;
        }
      }
      return <pre {...rest}>{children}</pre>;
    },

    a: ({ href = "", children }: { href?: string; children?: ReactNode }) =>
      href.startsWith("/") ? (
        <Link href={href}>{children}</Link>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      ),
  };
}
