"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useDict } from "@/components/DictProvider";
import { EmptyState } from "@/components/EmptyState";
import { Mascot } from "@/components/Mascot";
import { ChevronLeft, ChevronRight, CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import { fmt, href } from "@/lib/i18n";
import { readProgress, updateProgress, useProgress } from "@/lib/progress";
import { isDue, nextState, previewDays, today } from "@/lib/srs";
import type { Flashcard, Progress, Rating, ThemeOption } from "@/types/content";

export interface DeckOption {
  value: string;
  label: string;
  /** Título da seção na lista (ex.: nome da trilha de um grupo). */
  section?: string;
}

/** dia = vencidos e novos · errei = última resposta "Errei" · todos = todos os cards */
type Mode = "dia" | "errei" | "todos";
const MODES: Mode[] = ["dia", "errei", "todos"];

/** Filtros que valem em qualquer modo. Vazio = sem filtro. */
interface Filters {
  tema: string;
  grupo: string;
  conceito: string;
}

interface PickerOption {
  value: string;
  label: string;
  count: number;
  section?: string;
}

const RATING_STYLES = [
  "border-bad bg-bad-soft text-bad",
  "border-warn bg-warn-soft text-warn",
  "border-accent bg-accent-soft text-accent",
  "border-ok bg-ok-soft text-ok",
];

function inMode(card: Flashcard, mode: Mode, progress: Progress, day: string): boolean {
  if (mode === "dia") return isDue(progress.cards[card.key], day);
  if (mode === "errei") return progress.cards[card.key]?.lastRating === 0;
  return true;
}

/** `ignore` deixa um filtro de fora: é como contamos os cards de cada opção daquele filtro. */
function matches(card: Flashcard, f: Filters, ignore?: keyof Filters): boolean {
  if (ignore !== "tema" && f.tema && !card.tags.includes(f.tema)) return false;
  if (ignore !== "grupo" && f.grupo && `${card.track}/${card.group}` !== f.grupo) return false;
  if (ignore !== "conceito" && f.conceito && card.conceptKey !== f.conceito) return false;
  return true;
}

function buildQueue(cards: Flashcard[], mode: Mode, f: Filters, progress: Progress): Flashcard[] {
  const day = today();
  const list = cards.filter((c) => inMode(c, mode, progress, day) && matches(c, f));
  if (mode === "dia") list.sort((a, b) => (progress.cards[a.key]?.due ?? "").localeCompare(progress.cards[b.key]?.due ?? ""));
  return list;
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

const noop = () => () => {};
/** false no HTML estático, true depois que hidrata no navegador. */
function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function FlashcardSession({
  cards,
  groups,
  concepts,
  themes,
}: {
  cards: Flashcard[];
  groups: DeckOption[];
  concepts: DeckOption[];
  themes: ThemeOption[];
}) {
  const { dict } = useDict();
  const t = dict.cards;
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const progress = useProgress();
  const hydrated = useHydrated();
  const [round, setRound] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);

  // URL: ?modo=dia|errei|todos&tema=s3&grupo=saa/security&conceito=saa/security/iam-roles
  // (links antigos ?modo=dominio|conceito&alvo=... continuam funcionando)
  const rawMode = search.get("modo");
  const legacyTarget = search.get("alvo") ?? "";
  const mode: Mode = rawMode === "dominio" || rawMode === "conceito" ? "todos" : MODES.includes(rawMode as Mode) ? (rawMode as Mode) : "dia";
  const filters: Filters = {
    tema: search.get("tema") ?? "",
    grupo: search.get("grupo") ?? (rawMode === "dominio" ? legacyTarget : ""),
    conceito: search.get("conceito") ?? (rawMode === "conceito" ? legacyTarget : ""),
  };
  const activeFilters = [filters.tema, filters.grupo, filters.conceito].filter(Boolean).length;
  const hasFilters = activeFilters > 0;

  const setParams = useCallback(
    (patch: Partial<Filters & { modo: Mode }>) => {
      const next = { modo: mode, ...filters, ...patch };
      const qs = new URLSearchParams();
      qs.set("modo", next.modo);
      if (next.tema) qs.set("tema", next.tema);
      if (next.grupo) qs.set("grupo", next.grupo);
      if (next.conceito) qs.set("conceito", next.conceito);
      router.replace(`${pathname}?${qs.toString()}`, { scroll: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, filters.tema, filters.grupo, filters.conceito, pathname, router],
  );
  const clearFilters = () => setParams({ tema: "", grupo: "", conceito: "" });

  // A fila é montada uma vez por sessão, com o progresso daquele momento:
  // responder um card não o tira da fila no meio da sessão.
  const queue = useMemo(
    () => (hydrated ? buildQueue(cards, mode, filters, readProgress()) : null),
    // `round` recomeça a sessão com o progresso atualizado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hydrated, cards, mode, filters.tema, filters.grupo, filters.conceito, round],
  );

  // Quantos cards cada opção de filtro tem no modo atual, respeitando os outros filtros.
  const counts = useMemo(() => {
    const day = today();
    const themeCounts = new Map<string, number>();
    const groupCounts = new Map<string, number>();
    let themeTotal = 0;
    let groupTotal = 0;
    for (const c of cards) {
      if (!inMode(c, mode, progress, day)) continue;
      if (matches(c, filters, "tema")) {
        themeTotal++;
        for (const tag of c.tags) themeCounts.set(tag, (themeCounts.get(tag) ?? 0) + 1);
      }
      if (matches(c, filters, "grupo")) {
        groupTotal++;
        const g = `${c.track}/${c.group}`;
        groupCounts.set(g, (groupCounts.get(g) ?? 0) + 1);
      }
    }
    const wrong = cards.filter((c) => progress.cards[c.key]?.lastRating === 0).length;
    return { themeCounts, themeTotal, groupCounts, groupTotal, wrong };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, mode, progress, filters.tema, filters.grupo, filters.conceito]);

  const themeOptions: PickerOption[] = themes.map((th) => ({ ...th, count: counts.themeCounts.get(th.value) ?? 0 }));
  const groupOptions: PickerOption[] = groups.map((g) => ({ ...g, count: counts.groupCounts.get(g.value) ?? 0 }));
  const conceptLabel = concepts.find((c) => c.value === filters.conceito)?.label ?? filters.conceito;

  let empty = t.empty[mode];
  if (cards.length === 0) empty = t.empty.none;
  else if (hasFilters) empty = t.empty.filtered;

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-4 md:gap-6">
      <div className="flex flex-col gap-4">
        {/* Celular: abas curtas numa linha + botão "Filtros". Desktop: abas com o nome inteiro. */}
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t.modeGroup} className="flex min-w-0 flex-1 gap-1 rounded-full border-[1.5px] border-line p-1 md:gap-1.5 md:p-1.5">
            {MODES.map((m) => {
              const on = m === mode;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParams({ modo: m })}
                  className={`h-10 min-w-0 flex-1 truncate rounded-full px-2 text-sm md:px-4 ${on ? "bg-accent-soft font-extrabold text-accent" : "font-semibold text-muted"}`}
                >
                  <span className="md:hidden">{t.modesShort[m]}</span>
                  <span className="hidden md:inline">{t.modes[m]}</span>
                  {m === "errei" && counts.wrong > 0 && <span className="ml-1.5 font-mono text-xs">{counts.wrong}</span>}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            className={`relative flex h-12 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-4 text-sm font-bold md:hidden ${
              hasFilters ? "border-cta bg-cta/15 text-ink" : "border-line text-ink"
            }`}
          >
            <FilterIcon size={16} />
            {t.filters}
            {hasFilters && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cta px-1 font-display text-[11px] font-extrabold text-[#1e3a5f]">
                {activeFilters}
              </span>
            )}
          </button>
        </div>
        <p className="hidden text-sm text-muted md:block">{t.modeHints[mode]}</p>

        <div role="group" aria-label={t.filters} className="hidden flex-wrap items-center gap-2 md:flex">
          <FilterPicker
            id="tema"
            label={t.themeLabel}
            allLabel={t.allThemes}
            options={themeOptions}
            total={counts.themeTotal}
            value={filters.tema}
            onChange={(tema) => setParams({ tema })}
            searchPlaceholder={t.searchTheme}
          />
          <FilterPicker
            id="grupo"
            label={t.groupLabel}
            allLabel={t.allGroups}
            options={groupOptions}
            total={counts.groupTotal}
            value={filters.grupo}
            onChange={(grupo) => setParams({ grupo })}
          />
          {filters.conceito && <ConceptChip label={conceptLabel} onRemove={() => setParams({ conceito: "" })} />}
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="h-10 rounded-full px-3 text-sm font-bold text-accent">
              {t.clearFilters}
            </button>
          )}
        </div>
      </div>

      {queue === null && <div className="h-[420px] rounded-3xl bg-sunken" />}
      {queue !== null && queue.length === 0 && (
        <EmptyState title={empty.title} text={empty.text}>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="mt-1 h-11 rounded-full border-[1.5px] border-line px-5 font-bold">
              {t.clearFilters}
            </button>
          )}
        </EmptyState>
      )}
      {queue !== null && queue.length > 0 && (
        // `key` zera o estado do baralho (posição, placar) a cada nova sessão ou filtro.
        <Deck
          key={`${mode}|${filters.tema}|${filters.grupo}|${filters.conceito}|${round}`}
          queue={queue}
          onRestart={() => setRound((r) => r + 1)}
          onReviewWrong={() => setParams({ modo: "errei" })}
        />
      )}

      {sheetOpen && (
        <FilterSheet
          themeOptions={themeOptions}
          themeTotal={counts.themeTotal}
          groupOptions={groupOptions}
          groupTotal={counts.groupTotal}
          filters={filters}
          conceptLabel={conceptLabel}
          onChange={setParams}
          onClear={clearFilters}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}

function ConceptChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  const { dict } = useDict();
  const t = dict.cards;
  return (
    <span className="flex h-10 min-w-0 items-center gap-1 rounded-full bg-accent-soft pl-4 pr-1 text-sm font-bold text-accent">
      <span className="min-w-0 max-w-[220px] truncate">
        {t.conceptLabel}: {label}
      </span>
      <button type="button" onClick={onRemove} aria-label={fmt(t.removeFilter, { f: label })} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-surface">
        <CloseIcon size={14} />
      </button>
    </span>
  );
}

/**
 * Lista de opções com teclado (↑ ↓ Enter Esc), seções opcionais e busca opcional.
 * Usada no menu suspenso do desktop e no painel de filtros do celular.
 */
function OptionList({
  id,
  label,
  allLabel,
  options: rawOptions,
  total,
  value,
  onChoose,
  onEscape,
  searchPlaceholder,
  listClassName = "max-h-[320px]",
}: {
  id: string;
  label: string;
  allLabel: string;
  options: PickerOption[];
  total: number;
  value: string;
  onChoose: (value: string) => void;
  onEscape?: () => void;
  searchPlaceholder?: string;
  listClassName?: string;
}) {
  const { dict } = useDict();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Foco ao abrir: no campo de busca, ou na própria lista.
  useEffect(() => {
    (searchPlaceholder ? inputRef.current : listRef.current)?.focus();
  }, [searchPlaceholder]);

  const options = useMemo(() => {
    const all: PickerOption[] = [{ value: "", label: allLabel, count: total }, ...rawOptions];
    const q = normalize(query.trim());
    return q ? all.filter((o) => o.value && (normalize(o.label).includes(q) || o.value.includes(q))) : all;
  }, [rawOptions, total, query, allLabel]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && options[active]) {
      e.preventDefault();
      onChoose(options[active].value);
    } else if (e.key === "Escape" && onEscape) {
      e.preventDefault();
      onEscape();
    }
  }

  return (
    <>
      {searchPlaceholder && (
        <label className="flex h-12 shrink-0 items-center gap-2.5 border-b-[1.5px] border-line px-4">
          <SearchIcon size={16} className="text-muted" />
          <span className="sr-only">{searchPlaceholder}</span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={searchPlaceholder}
            role="combobox"
            aria-expanded
            aria-controls={`lista-${id}`}
            aria-activedescendant={options[active] ? `${id}-${active}` : undefined}
            className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </label>
      )}
      <ul
        ref={listRef}
        id={`lista-${id}`}
        role="listbox"
        aria-label={label}
        tabIndex={searchPlaceholder ? undefined : -1}
        onKeyDown={searchPlaceholder ? undefined : onKeyDown}
        aria-activedescendant={searchPlaceholder || !options[active] ? undefined : `${id}-${active}`}
        className={`overflow-y-auto p-1.5 outline-none ${listClassName}`}
      >
        {options.map((o, i) => {
          const selected = o.value === value;
          const showSection = o.section && o.section !== options[i - 1]?.section;
          return (
            <Fragment key={o.value || "__todos"}>
              {showSection && (
                <li role="presentation" className="px-3.5 pb-1 pt-3 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">
                  {o.section}
                </li>
              )}
              <li
                id={`${id}-${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onClick={() => onChoose(o.value)}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] ${i === active ? "bg-sunken" : ""} ${
                  o.count === 0 && o.value ? "text-muted" : ""
                }`}
              >
                <span className={`flex-1 ${selected ? "font-extrabold text-accent" : "font-semibold"}`}>
                  {selected && "✓ "}
                  {o.label}
                </span>
                <span className="rounded-full bg-sunken px-2 py-0.5 font-mono text-xs text-muted">{o.count}</span>
              </li>
            </Fragment>
          );
        })}
        {options.length === 0 && <li className="px-3.5 py-3 text-sm text-muted">{dict.cards.noThemes}</li>}
      </ul>
    </>
  );
}

/** Desktop: filtro em "pílula" que abre um menu suspenso (no lugar do <select> nativo). */
function FilterPicker({
  id,
  label,
  allLabel,
  options,
  total,
  value,
  onChange,
  searchPlaceholder,
}: {
  id: string;
  label: string;
  allLabel: string;
  options: PickerOption[];
  total: number;
  value: string;
  onChange: (value: string) => void;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = options.find((o) => o.value === value)?.label ?? allLabel;

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-10 items-center gap-2 rounded-full border-[1.5px] px-4 text-sm ${
          value ? "border-cta bg-cta/15 font-bold text-ink" : "border-line bg-surface text-muted"
        }`}
      >
        <span>{label}:</span>
        <span className="max-w-[160px] truncate font-bold text-ink">{current}</span>
        <ChevronRight size={14} className={`transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 flex w-[min(340px,calc(100vw-40px))] flex-col overflow-hidden rounded-3xl border-[1.5px] border-line bg-surface shadow-[0_20px_50px_rgba(30,58,95,0.18)]">
          <OptionList
            id={id}
            label={label}
            allLabel={allLabel}
            options={options}
            total={total}
            value={value}
            onChoose={(v) => {
              onChange(v);
              close();
            }}
            onEscape={close}
            searchPlaceholder={searchPlaceholder}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Celular: painel que sobe de baixo com os filtros. Tema e Grupo abrem a lista
 * dentro do próprio painel; escolher uma opção aplica o filtro e fecha.
 */
function FilterSheet({
  themeOptions,
  themeTotal,
  groupOptions,
  groupTotal,
  filters,
  conceptLabel,
  onChange,
  onClear,
  onClose,
}: {
  themeOptions: PickerOption[];
  themeTotal: number;
  groupOptions: PickerOption[];
  groupTotal: number;
  filters: Filters;
  conceptLabel: string;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const { dict } = useDict();
  const t = dict.cards;
  const [view, setView] = useState<"main" | "tema" | "grupo">("main");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const themeLabel = themeOptions.find((o) => o.value === filters.tema)?.label ?? t.allThemes;
  const groupLabel = groupOptions.find((o) => o.value === filters.grupo)?.label ?? t.allGroups;

  const row = (labelText: string, valueText: string, active: boolean, onClick: () => void) => (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left hover:bg-sunken">
      <span className="flex flex-1 flex-col">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{labelText}</span>
        <span className={`font-display text-base font-extrabold ${active ? "text-accent" : "text-ink"}`}>{valueText}</span>
      </span>
      <ChevronRight size={18} className="text-muted" />
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={t.filters}>
      <div className="absolute inset-0 bg-[#1e3a5f]/40" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col rounded-t-[28px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl">
        <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" />

        <div className="flex shrink-0 items-center gap-2 px-4 pb-2 pt-3">
          {view !== "main" && (
            <button type="button" onClick={() => setView("main")} aria-label={t.backToFilters} className="grid size-10 place-items-center rounded-full bg-sunken">
              <ChevronLeft size={18} />
            </button>
          )}
          <h2 className="flex-1 font-display text-lg font-extrabold">
            {view === "tema" ? t.themeLabel : view === "grupo" ? t.groupLabel : t.filters}
          </h2>
          <button type="button" onClick={onClose} aria-label={t.closeFilters} className="grid size-10 place-items-center rounded-full bg-sunken">
            <CloseIcon size={18} />
          </button>
        </div>

        {view === "main" && (
          <div className="flex flex-col gap-1 overflow-y-auto px-2 pb-2">
            {row(t.themeLabel, themeLabel, Boolean(filters.tema), () => setView("tema"))}
            {row(t.groupLabel, groupLabel, Boolean(filters.grupo), () => setView("grupo"))}
            {filters.conceito && (
              <div className="px-2 pt-1">
                <ConceptChip label={conceptLabel} onRemove={() => onChange({ conceito: "" })} />
              </div>
            )}
            <div className="mt-3 flex gap-2 px-2">
              {(filters.tema || filters.grupo || filters.conceito) && (
                <button type="button" onClick={onClear} className="h-12 flex-1 rounded-full border-[1.5px] border-line font-bold">
                  {t.clearFilters}
                </button>
              )}
              <button type="button" onClick={onClose} className="h-12 flex-1 rounded-full bg-cta font-display font-extrabold text-on-cta">
                {t.closeFilters}
              </button>
            </div>
          </div>
        )}

        {view !== "main" && (
          <div className="flex min-h-0 flex-1 flex-col">
            <OptionList
              id={`sheet-${view}`}
              label={view === "tema" ? t.themeLabel : t.groupLabel}
              allLabel={view === "tema" ? t.allThemes : t.allGroups}
              options={view === "tema" ? themeOptions : groupOptions}
              total={view === "tema" ? themeTotal : groupTotal}
              value={view === "tema" ? filters.tema : filters.grupo}
              onChoose={(v) => {
                onChange(view === "tema" ? { tema: v } : { grupo: v });
                onClose();
              }}
              onEscape={() => setView("main")}
              searchPlaceholder={view === "tema" ? t.searchTheme : undefined}
              listClassName="min-h-0 flex-1 px-2"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Deck({ queue, onRestart, onReviewWrong }: { queue: Flashcard[]; onRestart: () => void; onReviewWrong: () => void }) {
  const { lang, dict } = useDict();
  const t = dict.cards;
  const progress = useProgress();
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState([0, 0, 0, 0]);
  // Aviso "Registrado: Bom · volta em 2 dias" depois de cada resposta (some sozinho).
  const [feedback, setFeedback] = useState<{ r: Rating; days: number; id: number } | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);

  const total = queue.length;
  const done = idx >= total;
  const card = done ? undefined : queue[idx];

  const move = useCallback(
    (d: number) => {
      setIdx((i) => Math.max(0, Math.min(total - 1, i + d)));
      setFlipped(false);
    },
    [total],
  );

  const rate = useCallback(
    (r: Rating) => {
      if (!card) return;
      const day = today();
      const days = previewDays(readProgress().cards[card.key], r);
      updateProgress((p) => ({ ...p, cards: { ...p.cards, [card.key]: nextState(p.cards[card.key], r, day) } }));
      setTally((tl) => tl.map((n, i) => (i === r ? n + 1 : n)));
      setFeedback({ r, days, id: Date.now() });
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
      feedbackTimer.current = setTimeout(() => setFeedback(null), 2800);
      setIdx((i) => i + 1);
      setFlipped(false);
      cardRef.current?.focus({ preventScroll: true });
    },
    [card],
  );

  // Atalhos: Espaço/Enter vira, setas navegam, 1–4 respondem.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || el?.isContentEditable) return;
      if (document.querySelector("dialog[open], [role=dialog][aria-modal=true]") || !card) return;
      // Em botões e links, Espaço/Enter já disparam o clique nativo.
      const onControl = tag === "BUTTON" || tag === "A";
      if ((e.key === " " || e.key === "Enter") && !onControl) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        move(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(-1);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        rate((Number(e.key) - 1) as Rating);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, flipped, move, rate]);

  const when = (days: number) => (days === 0 ? t.today : days === 1 ? t.inOneDay : fmt(t.inDays, { n: days }));
  const whenShort = (days: number) => (days === 0 ? t.today : days === 1 ? "1d" : `${days}d`);

  if (done) {
    return (
      <section aria-labelledby="h-done" className="flex flex-col items-center gap-4 rounded-[26px] border-[1.5px] border-line px-7 py-12 text-center">
        <Mascot mood="proud" size={170} />
        <h2 id="h-done" className="font-display text-2xl font-extrabold">
          {t.doneTitle}
        </h2>
        <ul className="flex flex-wrap justify-center gap-5 text-sm text-muted">
          {tally.map((n, i) => (
            <li key={i}>
              <strong className="font-display text-lg font-extrabold text-ink">{n}</strong> {t.tally[i]}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-center gap-2.5">
          {tally[0] > 0 && (
            <button type="button" onClick={onReviewWrong} className="h-11 rounded-full bg-cta px-5 font-display font-extrabold text-on-cta">
              {t.reviewWrong}
            </button>
          )}
          <button type="button" onClick={onRestart} className="h-11 rounded-full border-[1.5px] border-line px-5 font-bold">
            {t.restart}
          </button>
          <Link href={href(lang)} className="inline-flex h-11 items-center rounded-full px-5 font-bold">
            {t.backHome}
          </Link>
        </div>
      </section>
    );
  }

  return (
    // pb no celular: espaço para a barra de botões fixa no rodapé da tela.
    <div className="flex flex-col gap-4 pb-24 md:gap-5 md:pb-0">
      <div className="flex items-center gap-3.5">
        <span className="whitespace-nowrap font-mono text-sm text-muted">
          {idx + 1} / {total}
        </span>
        <span
          role="progressbar"
          aria-label={t.sessionProgress}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={idx}
          className="block h-1.5 flex-1 overflow-hidden rounded bg-line"
        >
          <span className="block h-full bg-cta transition-[width]" style={{ width: `${(idx / total) * 100}%` }} />
        </span>
      </div>

      {/* Placar da sessão + confirmação da última resposta (lida por leitores de tela). */}
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
        <ul aria-label={t.sessionTally} className="flex flex-wrap gap-1.5">
          {t.ratings.map((label, i) => (
            <li key={label} className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${tally[i] ? RATING_STYLES[i] : "border-line text-muted"}`}>
              {label} {tally[i]}
            </li>
          ))}
        </ul>
        <p role="status" aria-live="polite" className="min-h-6">
          {feedback && (
            <span key={feedback.id} className={`rise inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-bold ${RATING_STYLES[feedback.r]}`}>
              ✓ {fmt(t.registered, { r: t.ratings[feedback.r], t: when(feedback.days) })}
            </span>
          )}
        </p>
      </div>

      {/* No celular o card ocupa a altura que sobra na tela; no desktop fica com 360px. */}
      <button
        ref={cardRef}
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? `${t.back}: ${card!.back}` : `${t.front}: ${card!.front}. ${t.flipHint}`}
        className="flip-scene block h-[clamp(260px,calc(100svh-300px),460px)] w-full cursor-pointer rounded-[26px] text-left transition-transform duration-200 hover:-translate-y-1 md:h-[360px]"
      >
        <span aria-live="polite" className={`flip-inner block ${flipped ? "is-flipped" : ""}`}>
          <span className="flip-face flex flex-col rounded-[26px] border-[1.5px] border-line bg-surface px-6 py-6 shadow-[0_10px_30px_rgba(30,58,95,0.07)] md:px-8 md:py-7">
            <span className="flex justify-between gap-3 font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">
              <span>{t.front}</span>
              <span className="truncate">{card!.conceptTitle}</span>
            </span>
            <span className="flex flex-1 items-center font-display text-[clamp(20px,3vw,26px)] font-bold leading-snug">{card!.front}</span>
            <span className="text-[13px] text-muted">{t.flipHint}</span>
          </span>
          <span className="flip-face flip-back flex flex-col gap-4 overflow-y-auto rounded-[26px] border-2 border-cta bg-surface px-6 py-6 md:px-8 md:py-7">
            <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#c2405a] dark:text-cta">{t.back}</span>
            <span className="font-display text-[clamp(19px,2.6vw,23px)] font-bold leading-snug">{card!.back}</span>
            {card!.why && (
              <span className="mt-auto block rounded-2xl bg-sunken px-4 py-3.5 text-[15px] leading-relaxed">
                <strong className="mb-1 block font-display text-xs font-extrabold text-muted">{t.why}</strong>
                {card!.why}
              </span>
            )}
          </span>
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-end gap-2 text-[13px] text-muted md:justify-between">
        <span className="hidden md:inline">{t.shortcuts}</span>
        <Link href={href(lang, card!.conceptPath)}>{t.openConcept} →</Link>
      </div>

      {/* Celular: barra fixa no rodapé (alcance do polegar). Desktop: fica no fluxo, abaixo do card. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:static md:-order-none md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto max-w-[760px]">
          {!flipped ? (
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => move(-1)} disabled={idx === 0} aria-label={t.prev} className="grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-line transition hover:bg-sunken disabled:opacity-40 disabled:hover:bg-transparent">
                <ChevronLeft />
              </button>
              <button type="button" onClick={() => setFlipped(true)} className="h-12 max-w-[320px] flex-1 rounded-full bg-cta font-display text-base font-extrabold text-on-cta transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(255,143,160,0.45)] active:translate-y-0 active:scale-[0.98]">
                {t.show}
              </button>
              <button type="button" onClick={() => move(1)} disabled={idx >= total - 1} aria-label={t.next} className="grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-line transition hover:bg-sunken disabled:opacity-40 disabled:hover:bg-transparent">
                <ChevronRight />
              </button>
            </div>
          ) : (
            <div role="group" aria-label={t.howWasIt} className="grid grid-cols-4 gap-2 md:gap-2.5">
              {t.ratings.map((label, i) => {
                const days = previewDays(progress.cards[card!.key], i as Rating);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => rate(i as Rating)}
                    className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl border-[1.5px] px-1 transition hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(30,58,95,0.14)] active:translate-y-0 active:scale-95 md:min-h-16 md:px-2 ${RATING_STYLES[i]}`}
                  >
                    <span className="flex items-center gap-2 font-display text-[14px] font-extrabold md:text-[15px]">
                      <span className="kbd hidden md:inline">{i + 1}</span>
                      {label}
                    </span>
                    <span className="text-xs">
                      <span className="md:hidden">{whenShort(days)}</span>
                      <span className="hidden md:inline">{fmt(t.backIn, { t: when(days) })}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
