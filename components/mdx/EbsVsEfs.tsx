import type { Locale } from "@/types/content";

/**
 * EBS vs EFS: a EC2 da AZ a grava um arquivo e a EC2 da AZ b tenta ler.
 * No EBS ela não alcança o disco (fica na outra AZ); no EFS as duas veem o mesmo arquivo.
 * Uso no MDX: <EbsVsEfs />. Animação só em CSS (.ee-* em globals.css); sem animação, mostra o resultado final.
 */

const TEXT = {
  pt: {
    ebsTitle: "EBS: disco de uma instância",
    efsTitle: "EFS: pasta compartilhada",
    vol: "Volume EBS",
    efs: "Amazon EFS",
    write: "grava",
    no: "✕ não alcança o disco",
    yes: "✓ lê o arquivo",
    caption: "A mesma gravação nos dois casos. No EBS, o arquivo fica preso ao disco da AZ a. No EFS, a outra instância lê na hora.",
    figure: "Animação: uma instância grava um arquivo; com EBS a instância da outra AZ não consegue ler, com EFS consegue",
  },
  en: {
    ebsTitle: "EBS: one instance's disk",
    efsTitle: "EFS: shared folder",
    vol: "EBS volume",
    efs: "Amazon EFS",
    write: "writes",
    no: "✕ can't reach the disk",
    yes: "✓ reads the file",
    caption: "The same write in both cases. With EBS, the file is tied to the disk in AZ a. With EFS, the other instance reads it right away.",
    figure: "Animation: one instance writes a file; with EBS the instance in the other AZ can't read it, with EFS it can",
  },
} as const;

const LINE = { fill: "none", stroke: "var(--muted)", strokeWidth: 1.5, strokeDasharray: "5 4" } as const;

function Zones({ title }: { title: string }) {
  return (
    <>
      <text x={8} y={16} fontSize={15} fontWeight={800} fill="var(--ink)">
        {title}
      </text>
      {[8, 206].map((x, i) => (
        <g key={x}>
          <rect x={x} y={28} width={186} height={146} rx={12} fill="none" stroke="var(--muted)" strokeWidth={1.2} strokeDasharray="3 4" />
          <text x={x + 10} y={47} fontSize={13} fill="var(--muted)">
            {i === 0 ? "AZ a" : "AZ b"}
          </text>
        </g>
      ))}
    </>
  );
}

function Ec2({ cx }: { cx: number }) {
  return (
    <g>
      <rect x={cx - 32} y={46} width={64} height={36} rx={9} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.4} />
      <text x={cx} y={69} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        EC2
      </text>
    </g>
  );
}

function Store({ x, width, label }: { x: number; width: number; label: string }) {
  return (
    <g>
      <rect x={x} y={126} width={width} height={36} rx={11} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth={1.6} />
      <text x={x + width / 2} y={149} fontSize={14} fontWeight={800} textAnchor="middle" fill="var(--ink)">
        {label}
      </text>
    </g>
  );
}

export function EbsVsEfs({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const write = (
    <text x={92} y={108} fontSize={13} textAnchor="end" fill="var(--muted)">
      {t.write}
    </text>
  );
  return (
    <figure aria-label={t.figure} className="flex flex-col gap-3 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <svg viewBox="0 0 400 382" className="mx-auto w-full max-w-[520px]" aria-hidden>
        <g>
          <Zones title={t.ebsTitle} />
          <path d="M101 82 V126" {...LINE} />
          <path d="M285 82 L162 142" {...LINE} />
          <circle className="ee-write" cx={101} cy={82} r={6} fill="var(--accent)" />
          <circle className="ee-try" cx={285} cy={82} r={6} fill="var(--bad)" />
          <Ec2 cx={101} />
          <Ec2 cx={285} />
          <Store x={40} width={122} label={t.vol} />
          {write}
          <g className="ee-result">
            <circle cx={223} cy={112} r={11} fill="var(--bad-soft)" stroke="var(--bad)" strokeWidth={1.6} />
            <path d="M218 107l10 10m0 -10l-10 10" stroke="var(--bad)" strokeWidth={2.4} strokeLinecap="round" />
            <text x={240} y={136} fontSize={13.5} fontWeight={800} fill="var(--bad)">
              {t.no}
            </text>
          </g>
        </g>

        <g transform="translate(0 204)">
          <Zones title={t.efsTitle} />
          <path d="M101 82 V126" {...LINE} />
          <path d="M285 82 V126" {...LINE} />
          <circle className="ee-write" cx={101} cy={82} r={6} fill="var(--accent)" />
          <circle className="ee-read" cx={285} cy={126} r={6} fill="var(--ok)" />
          <Ec2 cx={101} />
          <Ec2 cx={285} />
          <Store x={40} width={320} label={t.efs} />
          {write}
          <text className="ee-result" x={294} y={108} fontSize={13.5} fontWeight={800} fill="var(--ok)">
            {t.yes}
          </text>
        </g>
      </svg>
      <figcaption className="mx-auto max-w-[60ch] text-center text-sm leading-snug text-muted">{t.caption}</figcaption>
    </figure>
  );
}
