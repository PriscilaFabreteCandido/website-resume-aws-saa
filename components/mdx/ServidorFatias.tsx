import type { Locale } from "@/types/content";

/**
 * Como um servidor físico vira várias instâncias:
 *   <ServidorFatias />   → animação em 3 passos: o hardware → o hypervisor fatia → cada fatia vira a instância
 *                          de um cliente (núcleos e memória pintados com a cor do dono)
 *   <PredioAnalogia />   → a analogia do prédio: default, Dedicated Instance e Dedicated Host
 * SVG puro com as cores do tema; animação em CSS (globals.css, classes sf-*).
 */

const TEXT = {
  pt: {
    title: "Um servidor físico, várias instâncias",
    you: "Você",
    b: "Cliente B",
    c: "Cliente C",
    app: ["Sua app", "App do B", "App do C"],
    os: ["Linux", "Windows", "Linux"],
    res: ["4 vCPU · 16 GB", "8 vCPU · 32 GB", "4 vCPU · 16 GB"],
    hyp: "Hypervisor (Nitro): fatia e isola",
    server: "Servidor físico (é da AWS)",
    cpu: ["CPU 1 (socket)", "CPU 2 (socket)"],
    ram: "Memória (RAM)",
    note: "Simplificado: 1 quadrado = 1 núcleo · 1 bloco = 16 GB",
    free: "Livre",
    steps: [
      "1. O servidor físico: um computador grande, com 2 processadores (sockets), vários núcleos e muita memória. Ele é da AWS.",
      "2. O hypervisor (Nitro) divide esse hardware em fatias e põe uma parede entre elas.",
      "3. Cada fatia vira uma instância de um cliente só. Você usa os seus núcleos e a sua memória; o Cliente B, os dele. Ninguém entra na fatia do outro.",
    ],
    figure: "Animação: um servidor físico é dividido pelo hypervisor em instâncias de clientes diferentes",
    // Prédio
    bTitle: "A mesma ideia, num prédio",
    vazio: "vazio",
    panels: [
      ["Default", "Prédio dividido com outras empresas", "Cada um com a sua chave"],
      ["Dedicated Instance", "Prédio só da sua empresa", "A AWS escolhe o prédio; você não vê a planta"],
      ["Dedicated Host", "O prédio é seu", "Você vê a planta (sockets e núcleos) e paga o prédio, cheio ou vazio"],
    ],
    plan: "planta: 48 núcleos",
    hidden: "planta? 🙈",
    bFigure: "Desenho da analogia: prédio dividido, prédio só seu escolhido pela AWS e prédio que é seu",
  },
  en: {
    title: "One physical server, several instances",
    you: "You",
    b: "Client B",
    c: "Client C",
    app: ["Your app", "B's app", "C's app"],
    os: ["Linux", "Windows", "Linux"],
    res: ["4 vCPU · 16 GB", "8 vCPU · 32 GB", "4 vCPU · 16 GB"],
    hyp: "Hypervisor (Nitro): slices and isolates",
    server: "Physical server (owned by AWS)",
    cpu: ["CPU 1 (socket)", "CPU 2 (socket)"],
    ram: "Memory (RAM)",
    note: "Simplified: 1 square = 1 core · 1 block = 16 GB",
    free: "Free",
    steps: [
      "1. The physical server: a big computer with 2 processors (sockets), many cores and lots of memory. AWS owns it.",
      "2. The hypervisor (Nitro) splits this hardware into slices and puts a wall between them.",
      "3. Each slice becomes an instance of a single customer. You use your cores and memory; Client B uses theirs. Nobody gets into someone else's slice.",
    ],
    figure: "Animation: a physical server is split by the hypervisor into instances of different customers",
    bTitle: "The same idea, as a building",
    vazio: "empty",
    panels: [
      ["Default", "Building shared with other companies", "Each one has their own key"],
      ["Dedicated Instance", "Building only for your company", "AWS picks the building; you don't see the floor plan"],
      ["Dedicated Host", "The building is yours", "You see the floor plan (sockets and cores) and pay for the building, full or empty"],
    ],
    plan: "plan: 48 cores",
    hidden: "plan? 🙈",
    bFigure: "Analogy drawing: shared building, your own building picked by AWS, and a building you own",
  },
} as const;

type Owner = "you" | "b" | "c" | "free";

const STYLE: Record<Owner, { fill: string; stroke: string }> = {
  you: { fill: "var(--lilac-soft)", stroke: "var(--lilac)" },
  b: { fill: "var(--accent-soft)", stroke: "var(--accent)" },
  c: { fill: "var(--warn-soft)", stroke: "var(--warn)" },
  free: { fill: "none", stroke: "var(--muted)" },
};
const GRAY = { fill: "var(--surface)", stroke: "var(--muted)" };

/** Um quadradinho de hardware: começa cinza e ganha a cor do dono no passo 3. */
function Piece({ x, y, w, h, owner }: { x: number; y: number; w: number; h: number; owner: Owner }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} {...GRAY} strokeWidth={1.1} />
      {owner !== "free" && <rect className="sf-fill" x={x} y={y} width={w} height={h} rx={6} {...STYLE[owner]} strokeWidth={1.6} />}
      {owner === "free" && <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke="var(--muted)" strokeDasharray="3 3" strokeWidth={1.1} />}
    </g>
  );
}

function Lock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 8} ${y - 10})`}>
      <path d="M4 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="var(--ink)" strokeWidth={1.8} />
      <rect x={1} y={9} width={14} height={11} rx={3} fill="var(--yellow-soft)" stroke="var(--ink)" strokeWidth={1.5} />
    </g>
  );
}

export function ServidorFatias({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const owners: Owner[] = ["you", "b", "c"];
  const names = [t.you, t.b, t.c];
  const xs = [8, 142, 276];
  const cores: Owner[][] = [
    ["you", "you", "b", "b", "b", "b"],
    ["c", "c", "free", "free", "free", "free"],
  ];
  const ram: Owner[] = ["you", "b", "b", "c", "free", "free", "free", "free"];

  return (
    <figure aria-label={t.figure} className="flex flex-col items-center gap-3 rounded-[26px] bg-surface p-4 text-center ring-[1.5px] ring-line sm:p-6">
      <p className="font-display text-lg font-extrabold">{t.title}</p>
      <div className="w-full max-w-[480px]">
        <svg viewBox="0 0 400 494" className="w-full" aria-hidden>
          {/* Instâncias (passo 3) */}
          <g className="sf-inst">
            {owners.map((o, i) => {
              const x = xs[i];
              return (
                <g key={o}>
                  <rect x={x} y={14} width={116} height={156} rx={14} {...STYLE[o]} strokeWidth={1.8} />
                  <text x={x + 58} y={38} fontSize={17} fontWeight={800} textAnchor="middle" fill={STYLE[o].stroke}>
                    {names[i]}
                  </text>
                  <rect x={x + 12} y={50} width={92} height={34} rx={8} fill="var(--surface)" stroke={STYLE[o].stroke} strokeWidth={1.2} />
                  <text x={x + 58} y={73} fontSize={15} fontWeight={700} textAnchor="middle" fill="var(--ink)">
                    {t.app[i]}
                  </text>
                  <rect x={x + 12} y={92} width={92} height={28} rx={8} fill="var(--surface)" stroke={STYLE[o].stroke} strokeWidth={1.2} strokeDasharray="4 3" />
                  <text x={x + 58} y={111} fontSize={14} textAnchor="middle" fill="var(--ink)">
                    {t.os[i]}
                  </text>
                  <text x={x + 58} y={149} fontSize={14} fontWeight={700} textAnchor="middle" fill={STYLE[o].stroke}>
                    {t.res[i]}
                  </text>
                  <path d={`M${x + 58} 172 V190`} stroke={STYLE[o].stroke} strokeWidth={2} strokeDasharray="4 3" />
                </g>
              );
            })}
            <Lock x={133} y={92} />
            <Lock x={267} y={92} />
          </g>

          {/* Hypervisor (passo 2) */}
          <g className="sf-hyp">
            <rect x={8} y={192} width={384} height={34} rx={10} fill="var(--yellow-soft)" stroke="var(--ink)" strokeWidth={1.3} />
            <text x={200} y={215} fontSize={16} fontWeight={800} textAnchor="middle" fill="var(--ink)">
              {t.hyp}
            </text>
            <path d="M200 228 V246" stroke="var(--muted)" strokeWidth={2} />
          </g>

          {/* Servidor físico (passo 1) */}
          <rect x={8} y={248} width={384} height={240} rx={16} fill="var(--sunken)" stroke="var(--muted)" strokeWidth={1.6} />
          <text x={200} y={273} fontSize={17} fontWeight={800} textAnchor="middle" fill="var(--ink)">
            {t.server}
          </text>
          {[0, 1].map((s) => {
            const cx = s === 0 ? 22 : 206;
            return (
              <g key={s}>
                <rect x={cx} y={284} width={172} height={110} rx={10} fill="var(--surface)" stroke="var(--muted)" strokeWidth={1.3} />
                <text x={cx + 86} y={303} fontSize={14} fontWeight={700} textAnchor="middle" fill="var(--muted)">
                  {t.cpu[s]}
                </text>
                {cores[s].map((o, k) => (
                  <Piece key={k} x={cx + 14 + (k % 3) * 50} y={312 + Math.floor(k / 3) * 38} w={44} h={30} owner={o} />
                ))}
              </g>
            );
          })}
          <text x={22} y={420} fontSize={14} fontWeight={700} fill="var(--muted)">
            {t.ram}
          </text>
          {ram.map((o, k) => (
            <Piece key={k} x={22 + k * 45} y={428} w={40} h={26} owner={o} />
          ))}
          <text x={200} y={478} fontSize={13} textAnchor="middle" fill="var(--muted)">
            {t.note}
          </text>
        </svg>
      </div>

      <div className="sf-caps grid max-w-[48ch] text-[15px] leading-relaxed">
        {t.steps.map((s, i) => (
          <p key={i} className={`sf-cap sf-cap${i + 1}`}>
            {s}
          </p>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
        {(["you", "b", "c", "free"] as Owner[]).map((o) => (
          <span key={o} className="flex items-center gap-2">
            <svg width="20" height="16" aria-hidden>
              <rect x="1" y="1" width="18" height="14" rx="4" {...STYLE[o]} strokeWidth={1.4} strokeDasharray={o === "free" ? "3 3" : undefined} />
            </svg>
            {o === "you" ? t.you : o === "b" ? t.b : o === "c" ? t.c : t.free}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Um prédio com 3 andares × 2 apartamentos. */
function Building({ flats, t, host, under }: { flats: Owner[]; t: (typeof TEXT)[Locale]; host?: boolean; under: string }) {
  const name = (o: Owner) => (o === "you" ? t.you : o === "b" ? t.b : o === "c" ? t.c : t.vazio);
  const edge = host ? "var(--lilac)" : "var(--muted)";
  return (
    <svg viewBox="0 0 260 256" className="w-full" aria-hidden>
      <polygon points="30,74 130,20 230,74" fill="var(--sunken)" stroke={edge} strokeWidth={host ? 2.6 : 1.4} strokeLinejoin="round" />
      {host && (
        <text x={130} y={64} fontSize={22} textAnchor="middle">
          🔑
        </text>
      )}
      <rect x={40} y={74} width={180} height={150} fill="var(--sunken)" stroke={edge} strokeWidth={host ? 2.6 : 1.4} />
      {flats.map((o, k) => {
        const x = k % 2 === 0 ? 54 : 140;
        const y = 86 + Math.floor(k / 2) * 34;
        return (
          <g key={k}>
            <rect x={x} y={y} width={66} height={26} rx={6} {...STYLE[o]} strokeWidth={1.4} strokeDasharray={o === "free" ? "3 3" : undefined} />
            <text x={x + 33} y={y + 17.5} fontSize={12} fontWeight={o === "free" ? 400 : 700} textAnchor="middle" fill={o === "free" ? "var(--muted)" : STYLE[o].stroke}>
              {name(o)}
            </text>
          </g>
        );
      })}
      <rect x={116} y={194} width={28} height={30} rx={4} fill="var(--surface)" stroke={edge} strokeWidth={1.2} />
      <path d="M14 224 H246" stroke="var(--muted)" strokeWidth={1.4} />
      <text x={130} y={246} fontSize={13.5} fontWeight={700} textAnchor="middle" fill={host ? "var(--lilac)" : "var(--muted)"}>
        {under}
      </text>
    </svg>
  );
}

export function PredioAnalogia({ lang }: { lang: Locale }) {
  const t = TEXT[lang] ?? TEXT.pt;
  const data: { flats: Owner[]; host?: boolean; under: string }[] = [
    { flats: ["you", "b", "c", "b", "you", "c"], under: "" },
    { flats: ["you", "you", "you", "you", "free", "free"], under: t.hidden },
    { flats: ["you", "you", "you", "you", "you", "free"], host: true, under: t.plan },
  ];
  return (
    <figure aria-label={t.bFigure} className="@container flex flex-col gap-5 rounded-[26px] bg-surface p-4 ring-[1.5px] ring-line sm:p-6">
      <p className="text-center font-display text-lg font-extrabold">{t.bTitle}</p>
      <div className="grid gap-6 @lg:grid-cols-3 @lg:gap-3">
        {data.map((d, i) => (
          <div key={i} className="mx-auto flex w-full max-w-[260px] flex-col items-center gap-1.5 text-center @lg:max-w-[280px]">
            <p className="font-display text-lg font-extrabold">{t.panels[i][0]}</p>
            <Building flats={d.flats} t={t} host={d.host} under={d.under} />
            <p className="font-semibold leading-snug">{t.panels[i][1]}</p>
            <p className="text-sm leading-snug text-muted">{t.panels[i][2]}</p>
          </div>
        ))}
      </div>
    </figure>
  );
}
