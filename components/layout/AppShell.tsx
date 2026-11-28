"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useDict } from "@/components/DictProvider";
import { Mascot } from "@/components/Mascot";
import { ProgressActions } from "@/components/ProgressActions";
import { SearchDialog } from "@/components/layout/SearchDialog";
import { ChevronRight, CloseIcon, CloudLogo, DotsIcon, GlobeIcon, MoonIcon, NoteIcon, SearchIcon, SunIcon } from "@/components/icons";
import { fmt, href, swapLocale } from "@/lib/i18n";
import { useProgress } from "@/lib/progress";
import { isDue, today } from "@/lib/srs";
import { tones } from "@/lib/tones";
import type { NavTrack, SearchItem } from "@/types/content";

const LINKEDIN = "priscilafabretecandido";

export function AppShell({
  nav,
  search,
  cardKeys,
  children,
}: {
  nav: NavTrack[];
  search: SearchItem[];
  cardKeys: string[];
  children: React.ReactNode;
}) {
  const { lang, dict } = useDict();
  const pathname = usePathname() || `/${lang}/`;
  const [searchOpen, setSearchOpen] = useState(false);

  const isHome = pathname.replace(/\/$/, "") === `/${lang}`;
  const isCards = pathname.startsWith(`/${lang}/flashcards`);
  const showSidebar = !isHome && !isCards;
  const iconBtn = `grid size-10 shrink-0 place-items-center rounded-full text-ink no-underline sm:size-11 ${isHome ? "bg-surface" : "bg-sunken"}`;

  // "/" ou Ctrl/⌘+K abrem a busca, exceto enquanto se digita em um campo.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.key === "/" && !typing) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cta focus:px-4 focus:py-2 focus:text-on-cta"
      >
        {dict.nav.skip}
      </a>

      {/*
        Celular: logo e ícones numa linha, busca na linha de baixo.
        Desktop (md+): 3 colunas iguais nas laterais, então a busca fica no centro exato.
      */}
      <header
        className={`relative z-30 flex min-h-[68px] flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-7 md:grid md:grid-cols-[1fr_minmax(260px,460px)_1fr] md:gap-x-6 ${
          isHome ? "bg-hero" : "border-b-[1.5px] border-line bg-surface"
        }`}
      >
        <Link href={href(lang)} aria-label={dict.meta.title} className="flex items-center gap-2.5 text-ink no-underline md:justify-self-start">
          <span className="grid size-9 place-items-center rounded-full bg-cta">
            <CloudLogo />
          </span>
          {/* Em telas estreitas fica só a nuvem, para o header caber numa linha. */}
          <span className="hidden font-display text-lg font-extrabold min-[420px]:inline">{dict.meta.title}</span>
        </Link>

        {/* Na sessão de flashcards a busca sai do header: a tela fica só para os cards. */}
        {isCards ? (
          <span aria-hidden className="hidden md:block" />
        ) : (
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={`order-last flex h-11 w-full items-center gap-2.5 rounded-full px-4 text-left text-[15px] text-muted md:order-none ${
              isHome ? "bg-surface" : "bg-sunken"
            }`}
          >
            <SearchIcon size={17} />
            <span className="flex-1">{dict.nav.search}</span>
            <span className="kbd hidden sm:inline">/</span>
          </button>
        )}

        <nav aria-label="Atalhos" className="ml-auto flex items-center gap-1.5 sm:gap-2 md:justify-self-end">
          <FlashcardsButton cardKeys={cardKeys} className={iconBtn} />
          <LangButton pathname={pathname} onHero={isHome} />
          <ThemeToggle className={iconBtn} />
          <TopicsMenu nav={nav} pathname={pathname} className={iconBtn} />
        </nav>
      </header>

      <div className="flex flex-1">
        {showSidebar && (
          <aside className="hidden w-[300px] shrink-0 border-r-[1.5px] border-line lg:block">
            <div className="sticky top-0 max-h-screen overflow-y-auto px-4 py-7">
              <Sidebar nav={nav} pathname={pathname} />
            </div>
          </aside>
        )}
        <div id="conteudo" className="min-w-0 flex-1">
          {children}
        </div>
      </div>

      {/* Nos flashcards (celular) sobra espaço embaixo para a barra fixa de botões não cobrir o rodapé. */}
      {/* Menina à esquerda e o texto em duas linhas à direita: o bloco fica centralizado e não quebra feio no celular. */}
      <footer className={`flex justify-center border-t-[1.5px] border-line px-6 py-5 ${isCards ? "pb-28 md:pb-5" : ""}`}>
        {/* Celular: nuvem + texto em duas linhas. Desktop: tudo numa linha só. */}
        <div className="flex items-center gap-3">
          <Mascot mood="love" size={84} />
          <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-2">
            <span className="text-sm text-muted md:text-[15px]">{dict.footer.madeBy}</span>
            <a
              href={`https://www.linkedin.com/in/${LINKEDIN}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-2 font-display text-[15px] font-extrabold text-accent no-underline"
            >
              <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-[#2f6fb0] text-[13px] font-extrabold text-white">
                in
              </span>
              <span className="truncate">@{LINKEDIN}</span>
            </a>
          </div>
        </div>
      </footer>

      <SearchDialog items={search} open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

/** Árvore trilha → grupo → conceito. Usada no menu lateral e no painel "Temas abordados". */
function Sidebar({ nav, pathname, onNavigate }: { nav: NavTrack[]; pathname: string; onNavigate?: () => void }) {
  const { lang, dict } = useDict();
  return (
    <nav aria-label={dict.nav.tracks} onClick={(e) => (e.target as HTMLElement).closest("a") && onNavigate?.()} className="flex flex-col gap-6">
      {nav.map((t) => (
        <div key={t.slug} className="flex flex-col gap-0.5">
          <Link
            href={href(lang, `/${t.slug}/`)}
            className="mx-3 mb-1.5 flex items-center gap-2 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted no-underline hover:text-ink"
          >
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: tones[t.tone].strong }} />
            {t.name}
          </Link>
          {t.groups.map((g) => {
            const groupPath = href(lang, `/${t.slug}/${g.slug}/`);
            const groupActive = pathname === groupPath;
            return (
              <div key={g.slug} className="flex flex-col gap-0.5">
                <Link
                  href={groupPath}
                  aria-current={groupActive ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-xl px-3 py-1.5 font-display text-[15px] font-extrabold no-underline ${
                    groupActive ? "bg-accent-soft text-accent" : "text-ink"
                  }`}
                >
                  <span className="flex-1">{g.name}</span>
                  <span className="font-sans text-xs font-semibold text-muted">{g.concepts.length}</span>
                </Link>
                {/* Conceitos agrupados por tópico: Segurança › IAM › conceitos. */}
                {g.sections.map((s) => (
                  <div key={s.topic ?? "__sem-topico"} className={`flex flex-col gap-0.5 ${s.topic ? "ml-3" : ""}`}>
                    {s.topic && (
                      <p className="mt-1 flex items-center gap-1.5 px-3 py-1 font-display text-[13px] font-extrabold text-muted">
                        <span aria-hidden className="size-1.5 rounded-full bg-muted" />
                        {s.topic}
                      </p>
                    )}
                    {s.concepts.map((c) => {
                      const p = href(lang, c.path);
                      const active = pathname === p;
                      return (
                        <Link
                          key={c.key}
                          href={p}
                          aria-current={active ? "page" : undefined}
                          className={`ml-3 rounded-xl px-3 py-2 text-[15px] leading-snug no-underline ${
                            s.topic ? "border-l-[1.5px] border-line rounded-l-none" : ""
                          } ${active ? "bg-accent-soft font-bold text-accent" : "text-ink hover:bg-sunken"}`}
                        >
                          {c.title}
                        </Link>
                      );
                    })}
                  </div>
                ))}
                {g.concepts.length === 0 && <p className="mb-1 ml-6 text-sm text-muted">{dict.nav.noConcepts}</p>}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** ⋯ abre o painel "Temas abordados": atalho para todas as trilhas, grupos e conceitos. */
function TopicsMenu({ nav, pathname, className }: { nav: NavTrack[]; pathname: string; className: string }) {
  const { dict } = useDict();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={dict.nav.topics}
        title={dict.nav.topics}
        aria-expanded={open}
        aria-controls="temas-abordados"
        className={className}
      >
        <DotsIcon size={20} />
      </button>
      {open && (
        <div
          id="temas-abordados"
          role="dialog"
          aria-label={dict.nav.topics}
          className="absolute right-0 top-full z-50 mt-2 max-h-[75vh] w-[min(340px,calc(100vw-24px))] overflow-y-auto rounded-3xl border-[1.5px] border-line bg-surface px-3 pb-4 pt-3 shadow-[0_20px_50px_rgba(30,58,95,0.18)]"
        >
          <div className="mb-3 flex items-center justify-between pl-3">
            <p className="font-display text-base font-extrabold">{dict.nav.topics}</p>
            <button type="button" onClick={() => setOpen(false)} aria-label={dict.nav.close} className="grid size-10 place-items-center rounded-full bg-sunken">
              <CloseIcon size={18} />
            </button>
          </div>
          <TopicsTree nav={nav} pathname={pathname} onNavigate={() => setOpen(false)} />
          <div className="mx-3 my-4 h-[1.5px] bg-line" />
          <ProgressActions />
        </div>
      )}
    </div>
  );
}

/**
 * Versão compacta da árvore para o painel ⋯: trilha → grupo, com os conceitos
 * recolhidos. Só o grupo da página atual já abre expandido.
 */
function TopicsTree({ nav, pathname, onNavigate }: { nav: NavTrack[]; pathname: string; onNavigate: () => void }) {
  const { lang, dict } = useDict();
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const keys = new Set<string>();
    for (const t of nav)
      for (const g of t.groups)
        if (pathname === href(lang, `/${t.slug}/${g.slug}/`) || g.concepts.some((c) => pathname === href(lang, c.path))) keys.add(`${t.slug}/${g.slug}`);
    return keys;
  });

  function toggle(key: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <nav aria-label={dict.nav.tracks} onClick={(e) => (e.target as HTMLElement).closest("a") && onNavigate()} className="flex flex-col gap-5">
      {nav.map((t) => (
        <div key={t.slug} className="flex flex-col gap-0.5">
          <Link
            href={href(lang, `/${t.slug}/`)}
            className="mx-3 mb-1 flex items-center gap-2 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted no-underline hover:text-ink"
          >
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: tones[t.tone].strong }} />
            {t.name}
          </Link>
          {t.groups.map((g) => {
            const key = `${t.slug}/${g.slug}`;
            const isOpen = expanded.has(key);
            const listId = `temas-${t.slug}-${g.slug}`;
            return (
              <div key={g.slug}>
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-left font-display text-[15px] font-extrabold text-ink hover:bg-sunken"
                >
                  <ChevronRight size={16} className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-90" : ""}`} />
                  <span className="flex-1">{g.name}</span>
                  <span className="rounded-full bg-sunken px-2 py-0.5 font-sans text-xs font-semibold text-muted">{g.concepts.length}</span>
                </button>
                {isOpen && (
                  <ul id={listId} className="mb-1 ml-5 flex flex-col border-l-[1.5px] border-line pl-2">
                    {g.sections.flatMap((s) => [
                      ...(s.topic
                        ? [
                            <li key={`t-${s.topic}`} role="presentation" className="px-3 pb-0.5 pt-2 font-display text-[12px] font-extrabold uppercase tracking-[0.1em] text-muted">
                              {s.topic}
                            </li>,
                          ]
                        : []),
                      ...s.concepts.map((c) => {
                        const p = href(lang, c.path);
                        const active = pathname === p;
                        return (
                          <li key={c.key}>
                            <Link
                              href={p}
                              aria-current={active ? "page" : undefined}
                              className={`block rounded-xl py-2 pr-3 text-[15px] leading-snug no-underline ${s.topic ? "pl-5" : "pl-3"} ${
                                active ? "bg-accent-soft font-bold text-accent" : "text-ink hover:bg-sunken"
                              }`}
                            >
                              {c.title}
                            </Link>
                          </li>
                        );
                      }),
                    ])}
                    {g.concepts.length === 0 && <li className="px-3 py-2 text-sm text-muted">{dict.nav.noConcepts}</li>}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

/** Ícone de bloco de notas com o número de cards para revisar hoje. */
function FlashcardsButton({ cardKeys, className }: { cardKeys: string[]; className: string }) {
  const { lang, dict } = useDict();
  const progress = useProgress();
  const due = useMemo(() => {
    const d = today();
    return cardKeys.filter((k) => isDue(progress.cards[k], d)).length;
  }, [cardKeys, progress]);
  const label = due > 0 ? fmt(dict.nav.flashcardsDue, { n: due }) : dict.nav.flashcards;
  return (
    <Link href={href(lang, "/flashcards/")} aria-label={label} title={label} className={`relative ${className}`}>
      <NoteIcon size={20} />
      {due > 0 && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-cta px-1 font-display text-[11px] font-extrabold text-[#1e3a5f]"
        >
          {due > 99 ? "99+" : due}
        </span>
      )}
    </Link>
  );
}

/** Um clique troca o idioma, mantendo a página atual. */
function LangButton({ pathname, onHero }: { pathname: string; onHero: boolean }) {
  const { lang, dict } = useDict();
  const other = lang === "pt" ? "en" : "pt";
  return (
    <Link
      href={swapLocale(pathname, other)}
      hrefLang={other === "pt" ? "pt-BR" : "en"}
      aria-label={dict.nav.switchLang}
      title={dict.nav.switchLang}
      className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-ink no-underline sm:h-11 ${onHero ? "bg-surface" : "bg-sunken"}`}
    >
      <GlobeIcon size={18} />
      <span className="font-display text-[13px] font-extrabold uppercase">{lang}</span>
    </Link>
  );
}

function subscribeTheme(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

function ThemeToggle({ className }: { className: string }) {
  const { dict } = useDict();
  // O tema mora na classe .dark do <html> (aplicada antes da pintura pelo script do layout).
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.classList.contains("dark"), () => false);
  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("saa-review:theme", next ? "dark" : "light");
    } catch {
      // sem armazenamento: o tema vale só nesta visita
    }
  }
  return (
    <button type="button" onClick={toggle} aria-label={dict.nav.toggleTheme} title={dict.nav.toggleTheme} aria-pressed={dark} className={className}>
      {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}
