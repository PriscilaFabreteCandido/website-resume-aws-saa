"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { chevronMotion, Collapse } from "@/components/Collapse";
import { useDict } from "@/components/DictProvider";
import { EmptyState } from "@/components/EmptyState";
import { GlossaryText } from "@/components/Term";
import { Mascot } from "@/components/Mascot";
import { ChevronLeft, ChevronRight, CloseIcon, FilterIcon, SearchIcon } from "@/components/icons";
import { react, sparks } from "@/lib/celebrate";
import { fmt, formatDate, href } from "@/lib/i18n";
import { conceptLevel, isDueToday, readProgress, setConceptLevel, updateProgress, useProgress } from "@/lib/progress";
import { isDue, nextState, previewDays, today } from "@/lib/srs";
import type { CardState, Flashcard, Progress, Rating, ThemeOption } from "@/types/content";

export interface DeckOption {
  value: string;
  label: string;
  /** Título da seção na lista (ex.: nome da trilha de um grupo). */
  section?: string;
}

/**
 * dia = vencidos e novos · revisar = última resposta "Preciso revisar" ·
 * meio = última resposta "Meio termo" · domino = cards em "Já domino" (fora das outras abas) · todos = todos
 */
type Mode = "dia" | "revisar" | "meio" | "domino" | "todos";
const MODES: Mode[] = ["dia", "revisar", "meio", "domino", "todos"];
/** Links antigos (?modo=errei|acertei) continuam funcionando. */
const LEGACY_MODES: Record<string, Mode> = { errei: "revisar", acertei: "meio" };

/** Filtros que valem em qualquer modo. Vazio = sem filtro. O tema é grupo + tópico (opcional). */
interface Filters {
  grupo: string;
  topico: string;
  conceito: string;
}

interface PickerOption {
  value: string;
  label: string;
  count: number;
  section?: string;
  depth?: number;
}

/** Valor do filtro de tema na lista (`g|grupo` ou `t|grupo|tópico`). */
function themeValue(f: Filters): string {
  if (f.grupo && f.topico) return `t|${f.grupo}|${f.topico}`;
  return f.grupo ? `g|${f.grupo}` : "";
}

function parseTheme(v: string): Pick<Filters, "grupo" | "topico"> {
  const [kind, grupo = "", topico = ""] = v.split("|");
  if (kind === "t") return { grupo, topico };
  if (kind === "g") return { grupo, topico: "" };
  return { grupo: "", topico: "" };
}

function cardThemeKeys(c: Flashcard): string[] {
  const g = `${c.track}/${c.group}`;
  return c.topic ? [`g|${g}`, `t|${g}|${c.topic}`] : [`g|${g}`];
}

/**
 * As três respostas: 0 = Preciso revisar · 1 = Meio termo · 2 = Já domino.
 * No Leitner valem Errei (volta hoje), Bom (sobe uma caixa) e Fácil + "mastered" (sai dos flashcards).
 */
type Answer = 0 | 1 | 2;
const ANSWERS: Answer[] = [0, 1, 2];
const ANSWER_RATING: Record<Answer, Rating> = { 0: 0, 1: 2, 2: 3 };
const ANSWER_STYLES: Record<Answer, string> = {
  0: "border-bad bg-bad-soft text-bad",
  1: "border-accent bg-accent-soft text-accent",
  2: "border-ok bg-ok-soft text-ok",
};

/** Em qual das três respostas o card está agora. Progresso antigo: Difícil/Bom/Fácil contam como meio termo. */
function cardAnswer(s: CardState | undefined): Answer | null {
  if (!s) return null;
  if (s.mastered) return 2;
  return s.lastRating === 0 ? 0 : 1;
}

/** Sabia o card (meio termo ou já domino): usado no "% de acerto". */
const isRight = (s: CardState | undefined) => Boolean(s) && s!.lastRating !== 0;

/** Card fora da rotação: marcado "Já domino" ou de um conceito marcado "Já domino". */
function isMastered(card: Flashcard, progress: Progress): boolean {
  return Boolean(progress.cards[card.key]?.mastered) || conceptLevel(progress, card.conceptKey) === "domino";
}

/**
 * "Já domino" tira o card das abas (menos da aba "Já domino").
 * Conceito inteiro em "Já domino" volta a aparecer quando ele está no filtro de conceito.
 */
function isHidden(card: Flashcard, progress: Progress, f: Filters, mode: Mode): boolean {
  if (mode === "domino") return false;
  if (progress.cards[card.key]?.mastered) return true;
  return conceptLevel(progress, card.conceptKey) === "domino" && f.conceito !== card.conceptKey;
}

function inMode(card: Flashcard, mode: Mode, progress: Progress, day: string): boolean {
  if (mode === "dia") {
    // Conceito em "Já domino" só chega aqui quando está no filtro: aí vale a repetição espaçada normal.
    if (conceptLevel(progress, card.conceptKey) === "domino") return isDue(progress.cards[card.key], day);
    return isDueToday(progress, card.key, day);
  }
  if (mode === "domino") return isMastered(card, progress);
  if (mode === "revisar") return cardAnswer(progress.cards[card.key]) === 0;
  if (mode === "meio") return cardAnswer(progress.cards[card.key]) === 1;
  return true;
}

/** `ignore` deixa um filtro de fora: é como contamos os cards de cada opção daquele filtro. */
function matches(card: Flashcard, f: Filters, ignore?: "tema" | "conceito"): boolean {
  if (ignore !== "tema") {
    if (f.grupo && `${card.track}/${card.group}` !== f.grupo) return false;
    if (f.topico && card.topic !== f.topico) return false;
  }
  if (ignore !== "conceito" && f.conceito && card.conceptKey !== f.conceito) return false;
  return true;
}

function buildQueue(cards: Flashcard[], mode: Mode, f: Filters, progress: Progress): Flashcard[] {
  const day = today();
  const list = cards.filter((c) => !isHidden(c, progress, f, mode) && inMode(c, mode, progress, day) && matches(c, f));
  // "Preciso revisar" vem primeiro; depois, os que venceram há mais tempo.
  const focus = (c: Flashcard) => (conceptLevel(progress, c.conceptKey) === "revisar" ? 0 : 1);
  if (mode === "dia")
    list.sort((a, b) => focus(a) - focus(b) || (progress.cards[a.key]?.due ?? "").localeCompare(progress.cards[b.key]?.due ?? ""));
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
  concepts,
  themes,
}: {
  cards: Flashcard[];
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

  // URL: ?modo=dia|errei|acertei|todos&grupo=saa/ec2&topico=IAM&conceito=saa/iam/iam-roles
  // (links antigos ?modo=dominio|conceito&alvo=... continuam funcionando)
  const rawMode = search.get("modo");
  const legacyTarget = search.get("alvo") ?? "";
  const mode: Mode =
    rawMode === "dominio" || rawMode === "conceito"
      ? "todos"
      : LEGACY_MODES[rawMode ?? ""] ?? (MODES.includes(rawMode as Mode) ? (rawMode as Mode) : "dia");
  const filters: Filters = {
    grupo: search.get("grupo") ?? (rawMode === "dominio" ? legacyTarget : ""),
    topico: search.get("topico") ?? "",
    conceito: search.get("conceito") ?? (rawMode === "conceito" ? legacyTarget : ""),
  };
  const activeFilters = [filters.grupo, filters.conceito].filter(Boolean).length;
  const hasFilters = activeFilters > 0;

  const setParams = useCallback(
    (patch: Partial<Filters & { modo: Mode }>) => {
      const next = { modo: mode, ...filters, ...patch };
      const qs = new URLSearchParams();
      qs.set("modo", next.modo);
      if (next.grupo) qs.set("grupo", next.grupo);
      if (next.grupo && next.topico) qs.set("topico", next.topico);
      if (next.conceito) qs.set("conceito", next.conceito);
      router.replace(`${pathname}?${qs.toString()}`, { scroll: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, filters.grupo, filters.topico, filters.conceito, pathname, router],
  );
  const clearFilters = () => setParams({ grupo: "", topico: "", conceito: "" });
  const setTheme = (v: string) => setParams(parseTheme(v));

  // A fila é montada uma vez por sessão, com o progresso daquele momento:
  // responder um card não o tira da fila no meio da sessão.
  const queue = useMemo(
    () => (hydrated ? buildQueue(cards, mode, filters, readProgress()) : null),
    // `round` recomeça a sessão com o progresso atualizado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hydrated, cards, mode, filters.grupo, filters.topico, filters.conceito, round],
  );

  // Quantos cards cada opção de tema tem no modo atual, respeitando o filtro de conceito.
  const counts = useMemo(() => {
    const day = today();
    const themeCounts = new Map<string, number>();
    let themeTotal = 0;
    for (const c of cards) {
      if (isHidden(c, progress, filters, mode) || !inMode(c, mode, progress, day) || !matches(c, filters, "tema")) continue;
      themeTotal++;
      for (const k of cardThemeKeys(c)) themeCounts.set(k, (themeCounts.get(k) ?? 0) + 1);
    }
    const shown = cards.filter((c) => !isHidden(c, progress, filters, "todos"));
    const review = shown.filter((c) => cardAnswer(progress.cards[c.key]) === 0).length;
    const middle = shown.filter((c) => cardAnswer(progress.cards[c.key]) === 1).length;
    const mastered = cards.filter((c) => isMastered(c, progress)).length;
    return { themeCounts, themeTotal, review, middle, mastered };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, mode, progress, filters.grupo, filters.topico, filters.conceito]);

  const themeOptions: PickerOption[] = themes.map((th) => ({ ...th, count: counts.themeCounts.get(th.value) ?? 0 }));
  const currentTheme = themeValue(filters);
  const themeName = (() => {
    const opt = themes.find((o) => o.value === currentTheme);
    if (!opt) return t.allThemes;
    if (opt.depth === 0) return opt.label;
    const parent = themes.find((o) => o.value === `g|${filters.grupo}`);
    return parent ? `${parent.label.replace(/^\d+ · /, "")} › ${opt.label}` : opt.label;
  })();
  const conceptLabel = concepts.find((c) => c.value === filters.conceito)?.label ?? filters.conceito;
  const modeCount: Partial<Record<Mode, number>> = { revisar: counts.review, meio: counts.middle, domino: counts.mastered };

  let empty = t.empty[mode];
  if (cards.length === 0) empty = t.empty.none;
  else if (hasFilters) empty = t.empty.filtered;

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-4 md:gap-6">
      <StudyStats
        cards={cards}
        themes={themes}
        progress={progress}
        hydrated={hydrated}
        onPickTheme={(v) => setParams({ ...parseTheme(v), conceito: "", modo: "todos" })}
      />
      <div className="flex flex-col gap-4">
        {/* Celular: abas curtas numa linha + botão "Filtros". Desktop: abas com o nome inteiro. */}
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t.modeGroup} className="flex min-w-0 flex-1 gap-0.5 rounded-full border-[1.5px] border-line p-1 md:gap-1.5 md:p-1.5">
            {MODES.map((m) => {
              const on = m === mode;
              const n = hydrated ? modeCount[m] : undefined;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  title={t.modeHints[m]}
                  onClick={() => setParams({ modo: m })}
                  className={`h-10 min-w-0 flex-1 truncate rounded-full px-0.5 text-[12px] transition-colors min-[400px]:px-1 min-[400px]:text-[13px] sm:px-2 sm:text-sm md:px-3 ${
                    on ? "bg-accent-soft font-extrabold text-accent" : "font-semibold text-muted hover:bg-sunken hover:text-ink"
                  }`}
                >
                  <span className="md:hidden">{t.modesShort[m]}</span>
                  <span className="hidden md:inline">{t.modes[m]}</span>
                  {n ? <span className="ml-1 hidden font-mono text-xs min-[400px]:inline md:ml-1.5">{n}</span> : null}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={t.filters}
            className={`relative flex h-12 shrink-0 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-sm font-bold md:hidden ${
              hasFilters ? "border-cta bg-cta/15 text-ink" : "border-line text-ink"
            }`}
          >
            <FilterIcon size={16} />
            <span className="hidden min-[400px]:inline">{t.filters}</span>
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
            currentLabel={themeName}
            options={themeOptions}
            total={counts.themeTotal}
            value={currentTheme}
            onChange={setTheme}
            searchPlaceholder={t.searchTheme}
          />
          {filters.conceito && <ConceptChip label={conceptLabel} onRemove={() => setParams({ conceito: "" })} />}
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="h-10 rounded-full px-3 text-sm font-bold text-accent">
              {t.clearFilters}
            </button>
          )}
        </div>
      </div>

      {hydrated && (
        <LevelSummary
          progress={progress}
          concepts={concepts}
          focusedFilter={filters.conceito}
          onChange={() => setRound((r) => r + 1)}
        />
      )}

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
          key={`${mode}|${filters.grupo}|${filters.topico}|${filters.conceito}|${round}`}
          queue={queue}
          onRestart={() => setRound((r) => r + 1)}
          onReviewWrong={() => setParams({ modo: "revisar" })}
        />
      )}

      {sheetOpen && (
        <FilterSheet
          themeOptions={themeOptions}
          themeTotal={counts.themeTotal}
          themeValue={currentTheme}
          themeName={themeName}
          onTheme={setTheme}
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
  autoFocusSearch = true,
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
  /** false no celular: focar a busca abre o teclado e cobre a lista. */
  autoFocusSearch?: boolean;
}) {
  const { dict } = useDict();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Foco ao abrir: no campo de busca, ou na própria lista.
  useEffect(() => {
    (searchPlaceholder && autoFocusSearch ? inputRef.current : listRef.current)?.focus({ preventScroll: true });
  }, [searchPlaceholder, autoFocusSearch]);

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
        tabIndex={-1}
        onKeyDown={searchPlaceholder ? undefined : onKeyDown}
        aria-activedescendant={searchPlaceholder || !options[active] ? undefined : `${id}-${active}`}
        className={`overflow-y-auto overscroll-contain p-1.5 outline-none ${listClassName}`}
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
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl py-2.5 pr-3.5 text-[15px] ${o.depth ? "pl-9" : "pl-3.5"} ${
                  i === active ? "bg-sunken" : ""
                } ${o.count === 0 && o.value ? "text-muted" : ""}`}
              >
                {/* Tópico (IAM, S3…) recuado abaixo do grupo, como no menu "Temas abordados". */}
                {o.depth ? <span aria-hidden className="-ml-4 h-4 w-2.5 shrink-0 self-start rounded-bl-md border-b-[1.5px] border-l-[1.5px] border-line" /> : null}
                <span className={`flex-1 ${selected ? "font-extrabold text-accent" : o.depth ? "font-semibold" : "font-bold"}`}>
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
  currentLabel,
  options,
  total,
  value,
  onChange,
  searchPlaceholder,
}: {
  id: string;
  label: string;
  allLabel: string;
  currentLabel?: string;
  options: PickerOption[];
  total: number;
  value: string;
  onChange: (value: string) => void;
  searchPlaceholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = currentLabel ?? options.find((o) => o.value === value)?.label ?? allLabel;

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
        <span className="max-w-[240px] truncate font-bold text-ink">{current}</span>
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
  themeValue: currentTheme,
  themeName,
  onTheme,
  filters,
  conceptLabel,
  onChange,
  onClear,
  onClose,
}: {
  themeOptions: PickerOption[];
  themeTotal: number;
  themeValue: string;
  themeName: string;
  onTheme: (v: string) => void;
  filters: Filters;
  conceptLabel: string;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const { dict } = useDict();
  const t = dict.cards;
  const [view, setView] = useState<"main" | "tema">("main");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    // Trava a página de trás (no iOS só o body não basta).
    const html = document.documentElement;
    const prev = [document.body.style.overflow, html.style.overflow];
    document.body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      [document.body.style.overflow, html.style.overflow] = prev;
    };
  }, [onClose]);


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
      <div className="absolute inset-0 touch-none bg-[#1e3a5f]/40" onClick={onClose} />
      {/* Na lista de temas o painel tem altura fixa: buscar não faz ele pular. */}
      <div
        className={`absolute inset-x-0 bottom-0 flex flex-col overscroll-contain rounded-t-[28px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))] shadow-2xl ${
          view === "main" ? "max-h-[85svh]" : "h-[85svh]"
        }`}
      >
        <span aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line" />

        <div className="flex shrink-0 items-center gap-2 px-4 pb-2 pt-3">
          {view !== "main" && (
            <button type="button" onClick={() => setView("main")} aria-label={t.backToFilters} className="grid size-10 place-items-center rounded-full bg-sunken">
              <ChevronLeft size={18} />
            </button>
          )}
          <h2 className="flex-1 font-display text-lg font-extrabold">
            {view === "tema" ? t.themeLabel : t.filters}
          </h2>
          <button type="button" onClick={onClose} aria-label={t.closeFilters} className="grid size-10 place-items-center rounded-full bg-sunken">
            <CloseIcon size={18} />
          </button>
        </div>

        {view === "main" && (
          <div className="flex flex-col gap-1 overflow-y-auto overscroll-contain px-2 pb-2">
            {row(t.themeLabel, themeName, Boolean(currentTheme), () => setView("tema"))}
            {filters.conceito && (
              <div className="px-2 pt-1">
                <ConceptChip label={conceptLabel} onRemove={() => onChange({ conceito: "" })} />
              </div>
            )}
            <div className="mt-3 flex gap-2 px-2">
              {(filters.grupo || filters.conceito) && (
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
              id="sheet-tema"
              label={t.themeLabel}
              allLabel={t.allThemes}
              options={themeOptions}
              total={themeTotal}
              value={currentTheme}
              onChoose={(v) => {
                onTheme(v);
                onClose();
              }}
              onEscape={() => setView("main")}
              searchPlaceholder={t.searchTheme}
              autoFocusSearch={false}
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
  const [tally, setTally] = useState([0, 0, 0]);
  // Aviso "Registrado: Meio termo · volta em 2 dias" depois de cada resposta (some sozinho).
  const [feedback, setFeedback] = useState<{ a: Answer; days: number; id: number } | null>(null);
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

  // Celular: arrastar o card para o lado pula sem responder (esquerda = próximo, direita = anterior).
  // O botão "Pular" continua existindo: são duas formas de passar.
  // Os listeners são nativos e não passivos: quando o gesto é horizontal, o preventDefault impede o
  // navegador de rolar a página ou usar o gesto de voltar, que antes "roubavam" o arrasto.
  // O eixo é decidido com folga para o lado (o polegar faz um arco), e um movimento rápido também conta.
  const touch = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null; dx: number } | null>(null);
  const suppressClick = useRef(false);
  const [dragX, setDragX] = useState(0);
  const skip = useCallback(() => {
    setIdx((i) => Math.min(total, i + 1));
    setFlipped(false);
  }, [total]);
  const swipeRef = useRef({ skip, back: () => {} });
  useEffect(() => {
    swipeRef.current = { skip, back: () => move(-1) };
  }, [skip, move]);
  const cardKey = card?.key;
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const p = e.touches[0];
      touch.current = { x: p.clientX, y: p.clientY, t: performance.now(), axis: null, dx: 0 };
      suppressClick.current = false;
    };
    const onMove = (e: TouchEvent) => {
      const s = touch.current;
      if (!s) return;
      const p = e.touches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (!s.axis && Math.hypot(dx, dy) > 10) s.axis = Math.abs(dx) > Math.abs(dy) * 0.7 ? "x" : "y";
      if (s.axis === "x") {
        if (e.cancelable) e.preventDefault();
        suppressClick.current = true;
        s.dx = dx;
        setDragX(dx);
      }
    };
    const onEnd = (e: TouchEvent) => {
      const s = touch.current;
      touch.current = null;
      setDragX(0);
      if (!s || s.axis !== "x") return;
      // O clique "fantasma" do fim do arrasto chega logo; depois disso o próximo toque vale.
      setTimeout(() => (suppressClick.current = false), 400);
      const dx = e.changedTouches[0]?.clientX - s.x || s.dx;
      const fast = Math.abs(dx) > 30 && Math.abs(dx) / (performance.now() - s.t) > 0.4;
      if (dx < -60 || (fast && dx < 0)) swipeRef.current.skip();
      else if (dx > 60 || (fast && dx > 0)) swipeRef.current.back();
    };
    const onCancel = () => {
      touch.current = null;
      setDragX(0);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onCancel);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onCancel);
    };
  }, [cardKey]);
  function onCardClick() {
    // Um arrasto não pode virar o card no fim do gesto.
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setFlipped((f) => !f);
  }

  const rate = useCallback(
    (a: Answer) => {
      if (!card) return;
      const day = today();
      const r = ANSWER_RATING[a];
      const days = previewDays(readProgress().cards[card.key], r);
      updateProgress((p) => {
        const next = nextState(p.cards[card.key], r, day);
        // "Já domino" tira o card dos flashcards até outra resposta (na aba "Já domino").
        if (a === 2) next.mastered = true;
        return { ...p, cards: { ...p.cards, [card.key]: next } };
      });
      setTally((tl) => tl.map((n, i) => (i === a ? n + 1 : n)));
      setFeedback({ a, days, id: Date.now() });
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
      } else if (flipped && (e.key === "1" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        rate((Number(e.key) - 1) as Answer);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, flipped, move, rate]);

  const when = (days: number) => (days === 0 ? t.today : days === 1 ? t.inOneDay : fmt(t.inDays, { n: days }));

  if (done) {
    return (
      <section aria-labelledby="h-done" className="flex flex-col items-center gap-4 rounded-[26px] border-[1.5px] border-line px-7 py-12 text-center">
        <DoneMascot cheer={tally.some((n) => n > 0)} />
        <h2 id="h-done" className="font-display text-2xl font-extrabold">
          {t.doneTitle}
        </h2>
        <ul className="flex flex-wrap justify-center gap-5 text-sm text-muted">
          {ANSWERS.map((a) => (
            <li key={a}>
              <strong className="font-display text-lg font-extrabold text-ink">{tally[a]}</strong> {t.answers[a].toLowerCase()}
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

  // Verso e “por quê” dividem o glossário: cada termo é explicado só na primeira vez.
  const backSeen = new Set<string>();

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
          {ANSWERS.map((a) => (
            <li key={a} className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${tally[a] ? ANSWER_STYLES[a] : "border-line text-muted"}`}>
              {t.answers[a]} {tally[a]}
            </li>
          ))}
        </ul>
        <p role="status" aria-live="polite" className="min-h-6">
          {feedback && (
            <span key={feedback.id} className={`rise inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-bold ${ANSWER_STYLES[feedback.a]}`}>
              ✓ {feedback.a === 2 ? t.registeredOut : fmt(t.registered, { r: t.answers[feedback.a], t: when(feedback.days) })}
            </span>
          )}
        </p>
      </div>

      {/* No celular o card ocupa a altura que sobra na tela; no desktop fica com 360px. */}
      <div className="relative">
      {/* Desktop largo: setas para pular sem responder, fora do card, centralizadas na altura. */}
      <button
        type="button"
        onClick={() => move(-1)}
        disabled={idx === 0}
        aria-label={t.prev}
        className="absolute -left-[68px] top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full border-[1.5px] border-line bg-surface text-ink shadow-[0_6px_16px_rgba(30,58,95,0.10)] transition hover:-translate-x-0.5 hover:bg-sunken disabled:opacity-30 disabled:hover:translate-x-0 disabled:hover:bg-surface lg:grid"
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        onClick={skip}
        aria-label={t.skip}
        title={t.skip}
        className="absolute -right-[68px] top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full border-[1.5px] border-line bg-surface text-ink shadow-[0_6px_16px_rgba(30,58,95,0.10)] transition hover:translate-x-0.5 hover:bg-sunken lg:grid"
      >
        <ChevronRight />
      </button>
      <button
        ref={cardRef}
        type="button"
        onClick={onCardClick}
        aria-label={flipped ? `${t.back}: ${card!.back}` : `${t.front}: ${card!.front}. ${t.flipHint}`}
        style={dragX ? { transform: `translateX(${dragX}px) rotate(${dragX / 30}deg)`, transition: "none" } : undefined}
        className="flip-scene block h-[clamp(260px,calc(100svh-300px),460px)] w-full cursor-pointer touch-pan-y rounded-[26px] text-left transition-transform duration-200 hover:-translate-y-1 md:h-[360px]"
      >
        <span aria-live="polite" className={`flip-inner block ${flipped ? "is-flipped" : ""}`}>
          <span className="flip-face flex flex-col rounded-[26px] border-[1.5px] border-line bg-surface px-6 py-6 shadow-[0_10px_30px_rgba(30,58,95,0.07)] md:px-8 md:py-7">
            <span className="flex justify-between gap-3 font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted">
              <span>{t.front}</span>
              <span className="truncate">{card!.conceptTitle}</span>
            </span>
            <span className="flex flex-1 items-center font-display text-[clamp(20px,3vw,26px)] font-bold leading-snug"><span><GlossaryText text={card!.front} /></span></span>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-muted">
                <span className="md:hidden">{t.tapHint}</span>
                <span className="hidden md:inline">{t.flipHint}</span>
              </span>
              {/* Mostra que a resposta anterior ficou salva neste navegador. */}
              <LastAnswer state={progress.cards[card!.key]} />
            </span>
          </span>
          <span className="flip-face flip-back flex flex-col gap-4 overflow-y-auto rounded-[26px] border-2 border-cta bg-surface px-6 py-6 md:px-8 md:py-7">
            <span className="font-display text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#c2405a] dark:text-cta">{t.back}</span>
            <span className="font-display text-[clamp(19px,2.6vw,23px)] font-bold leading-snug"><span><GlossaryText text={card!.back} seen={backSeen} /></span></span>
            {card!.code && (
              // Quebra as linhas longas em vez de rolar para o lado (no celular, arrastar pula o card).
              <span className="block whitespace-pre-wrap break-words rounded-2xl bg-code-bg px-4 py-3.5 font-mono text-[12.5px] leading-relaxed text-code-ink md:text-[13px]">
                {card!.code}
              </span>
            )}
            {card!.why && (
              <span className="mt-auto block rounded-2xl bg-sunken px-4 py-3.5 text-[15px] leading-relaxed">
                <strong className="mb-1 block font-display text-xs font-extrabold text-muted">{t.why}</strong>
                <GlossaryText text={card!.why} seen={backSeen} />
              </span>
            )}
          </span>
        </span>
      </button>
      </div>

      {/* Atalho bem visível para a página do conceito deste card. */}
      <Link
        href={href(lang, card!.conceptPath)}
        className="group flex max-w-full items-center gap-2 self-start rounded-full px-1 py-1 text-sm text-accent no-underline hover:text-ink"
      >
        <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
        </svg>
        <span className="min-w-0 truncate">
          <span className="font-bold">{t.openConcept}:</span> <span className="underline decoration-accent/40 underline-offset-4">{card!.conceptTitle}</span>
        </span>
        <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
      </Link>

      <p className="hidden text-[13px] text-muted md:block">{t.shortcuts}</p>

      <RatingHelp />
      <CardTutorial />


      {/* Celular: barra fixa no rodapé (alcance do polegar). Desktop: fica no fluxo, abaixo do card. */}
      {/* Celular: antes de virar, "Anterior" e "Pular" (virar é tocar no card); depois, Errei/Acertei. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:static md:-order-none md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto max-w-[760px]">
          {!flipped ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => move(-1)}
                disabled={idx === 0}
                aria-label={t.prev}
                className="flex h-12 flex-1 items-center justify-center gap-1 rounded-full border-[1.5px] border-line text-sm font-bold transition hover:bg-sunken active:scale-[0.97] disabled:opacity-40 disabled:hover:bg-transparent md:size-11 md:flex-none md:shrink-0 lg:invisible"
              >
                <ChevronLeft size={18} />
                <span className="md:hidden">{t.prevShort}</span>
              </button>
              <button type="button" onClick={() => setFlipped(true)} className="hidden h-12 max-w-[320px] flex-1 rounded-full bg-cta font-display text-base font-extrabold text-on-cta transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(255,143,160,0.45)] active:translate-y-0 active:scale-[0.98] md:block">
                {t.show}
              </button>
              <button
                type="button"
                onClick={skip}
                aria-label={t.skip}
                title={t.skip}
                className="flex h-12 flex-1 items-center justify-center gap-1 rounded-full border-[1.5px] border-line text-sm font-bold transition hover:bg-sunken active:scale-[0.97] md:size-11 md:flex-none md:shrink-0 lg:invisible"
              >
                <span className="md:hidden">{t.skipShort}</span>
                <ChevronRight size={18} />
              </button>
            </div>
          ) : (
            // Três respostas: Preciso revisar · Meio termo · Já domino. Para não responder, setas ou arrastar o card.
            <div role="group" aria-label={t.howWasIt} className="grid grid-cols-3 gap-2 md:gap-2.5">
              {ANSWERS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => rate(a)}
                  title={t.ratingHelp[a]}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl border-[1.5px] px-1.5 text-center transition hover:-translate-y-0.5 hover:shadow-[0_6px_14px_rgba(30,58,95,0.14)] active:translate-y-0 active:scale-95 md:min-h-16 ${ANSWER_STYLES[a]}`}
                >
                  <span className="flex items-center gap-2 font-display text-[15px] font-extrabold leading-tight md:text-base">
                    <span className="kbd hidden md:inline">{a + 1}</span>
                    {t.answers[a]}
                  </span>
                  <span className="text-xs">
                    {a === 2 ? t.leavesDeck : fmt(t.backIn, { t: when(previewDays(progress.cards[card!.key], ANSWER_RATING[a])) })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const TUTORIAL_KEY = "saa-review:tutorial-cards:v1";
function readTutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === "1";
  } catch {
    return true;
  }
}

/**
 * Celular, primeira visita: mostra que tocar vira o card e arrastar pula.
 * Some ao tocar em "Entendi" e não volta mais (marcado no localStorage).
 */
function CardTutorial() {
  const { dict } = useDict();
  const t = dict.cards.tutorial;
  // No HTML estático conta como "já visto", para não piscar antes de hidratar.
  const seen = useSyncExternalStore(noop, readTutorialSeen, () => true);
  const [closed, setClosed] = useState(false);
  if (seen || closed) return null;

  function close() {
    try {
      localStorage.setItem(TUTORIAL_KEY, "1");
    } catch {
      // sem localStorage: mostra de novo na próxima visita, sem problema
    }
    setClosed(true);
  }

  const steps = [
    { icon: "👆", text: t.tap },
    { icon: "↔️", text: t.swipe },
    { icon: "✓", text: t.answer },
  ];

  // Portal no <body>: o card 3D (preserve-3d) desenharia por cima da sobreposição.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e3a5f]/60 p-4 pb-[max(16px,env(safe-area-inset-bottom))] md:hidden" role="dialog" aria-modal="true" aria-labelledby="tutorial-title">
      <div className="rise flex w-full max-w-[420px] flex-col items-center gap-4 rounded-[28px] bg-surface px-6 pb-6 pt-7 text-center shadow-2xl">
        {/* Mini card balançando para os lados, com o dedo por cima. */}
        <div aria-hidden className="relative grid h-36 w-full place-items-center overflow-hidden">
          <div className="tutorial-swipe grid h-32 w-24 place-items-center rounded-2xl border-[1.5px] border-line bg-surface shadow-[0_10px_24px_rgba(30,58,95,0.15)]">
            <span className="block h-2 w-12 rounded bg-line" />
          </div>
          <span className="tutorial-swipe absolute bottom-1 text-3xl">👆</span>
        </div>
        <h2 id="tutorial-title" className="font-display text-xl font-extrabold">
          {t.title}
        </h2>
        <ul className="flex w-full flex-col gap-2.5 text-left text-[15px] leading-snug">
          {steps.map((s) => (
            <li key={s.text} className="flex items-center gap-3 rounded-2xl bg-sunken px-4 py-3">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-base font-extrabold text-accent">
                {s.icon}
              </span>
              {s.text}
            </li>
          ))}
        </ul>
        <button type="button" onClick={close} autoFocus className="h-12 w-full rounded-full bg-cta font-display text-base font-extrabold text-on-cta">
          {t.ok}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/** Selo na frente do card: a última resposta salva e quando o card volta (ou "Novo"). */
function LastAnswer({ state }: { state: CardState | undefined }) {
  const { lang, dict } = useDict();
  const t = dict.cards;
  if (!state) {
    return <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-muted">{t.newCard}</span>;
  }
  const a = cardAnswer(state)!;
  const d = state.due <= today() ? t.today : formatDate(state.due, lang).slice(0, 5);
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${ANSWER_STYLES[a]}`}>
      {a === 2 ? t.answers[2] : fmt(t.lastAnswer, { r: t.answers[a], d })}
    </span>
  );
}

/** "Como funcionam as respostas?": o que cada botão faz com o card. */
function RatingHelp() {
  const { dict } = useDict();
  const t = dict.cards;
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border-[1.5px] border-line px-4 py-1 text-sm">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex min-h-10 w-full items-center gap-2 text-left font-bold text-ink">
        <span aria-hidden className="grid size-5 place-items-center rounded-full bg-accent-soft font-display text-xs font-extrabold text-accent">
          ?
        </span>
        <span className="flex-1">{t.helpTitle}</span>
        <ChevronRight size={14} className={`shrink-0 text-muted ${chevronMotion} ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      <Collapse open={open}>
        <ul className="flex flex-col gap-2 pb-3 pt-1">
          {ANSWERS.map((a) => (
            <li key={a} className="flex items-start gap-2.5 leading-relaxed">
              <span className={`mt-0.5 w-[112px] shrink-0 rounded-full border px-1 text-center text-xs font-extrabold ${ANSWER_STYLES[a]}`}>{t.answers[a]}</span>
              <span className="text-muted">{t.ratingHelp[a]}</span>
            </li>
          ))}
          <li className="pt-1 text-xs text-muted">
            <span className="md:hidden">{t.helpNoteMobile}</span>
            <span className="hidden md:inline">{t.helpNote}</span>
          </li>
        </ul>
      </Collapse>
    </div>
  );
}

/**
 * Painel "Seu desempenho": quantos cards já respondeu, % de acerto (Bom/Fácil),
 * quantos estão dominados e como está cada tema. Clicar num tema estuda só ele.
 */
function StudyStats({
  cards,
  themes,
  progress,
  hydrated,
  onPickTheme,
}: {
  cards: Flashcard[];
  themes: ThemeOption[];
  progress: Progress;
  hydrated: boolean;
  onPickTheme: (value: string) => void;
}) {
  const { dict } = useDict();
  const s = dict.cards.stats;
  const [open, setOpen] = useState(false);

  const stats = useMemo(() => {
    const day = today();
    let answered = 0;
    let right = 0;
    let mastered = 0;
    let due = 0;
    const per = new Map<string, { total: number; answered: number; right: number; wrong: number }>();
    for (const c of cards) {
      const st = progress.cards[c.key];
      if (isDueToday(progress, c.key, day)) due++;
      if (st) {
        answered++;
        if (isRight(st)) right++;
        if (st.mastered) mastered++;
      }
      for (const k of cardThemeKeys(c)) {
        const row = per.get(k) ?? { total: 0, answered: 0, right: 0, wrong: 0 };
        row.total++;
        if (st) {
          row.answered++;
          if (isRight(st)) row.right++;
          else if (st.lastRating === 0) row.wrong++;
        }
        per.set(k, row);
      }
    }
    return { answered, right, mastered, due, per };
  }, [cards, progress]);

  if (cards.length === 0) return null;
  if (!hydrated) return <div className="h-14 rounded-[22px] bg-sunken" />;

  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const accuracy = pct(stats.right, stats.answered);
  const tiles = [
    { value: `${stats.answered}/${cards.length}`, label: s.answered },
    { value: stats.answered ? `${accuracy}%` : "—", label: s.accuracy },
    { value: String(stats.mastered), label: s.mastered, title: s.masteredHint },
    { value: String(stats.due), label: s.due },
  ];
  const legend = [
    ["bg-ok", s.legendRight],
    ["bg-bad", s.legendWrong],
    ["bg-line", s.legendNew],
  ];

  return (
    <div className="rounded-[22px] border-[1.5px] border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-14 w-full items-center gap-3 rounded-[22px] px-4 text-left transition-colors hover:bg-sunken md:px-5"
      >
        <span className="shrink-0 font-display text-base font-extrabold">{s.title}</span>
        <span className="min-w-0 flex-1 truncate text-right text-sm text-muted">
          {stats.answered ? fmt(s.summary, { a: stats.answered, n: cards.length, p: accuracy }) : s.noneYet}
        </span>
        <ChevronRight size={16} className={`shrink-0 text-muted ${chevronMotion} ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>

      <Collapse open={open}>
        <div className="flex flex-col gap-5 px-4 pb-5 pt-1 md:px-5">
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {tiles.map((tile) => (
              <li key={tile.label} title={tile.title} className="flex flex-col rounded-2xl bg-sunken px-4 py-3">
                <strong className="font-display text-2xl font-extrabold">{tile.value}</strong>
                <span className="text-xs font-semibold text-muted">{tile.label}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.12em] text-muted">{s.byTheme}</h2>
              <ul aria-hidden className="flex flex-wrap gap-3 text-xs text-muted">
                {legend.map(([color, label]) => (
                  <li key={label} className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-full ${color}`} />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-muted">{s.hint}</p>
            <ul className="flex flex-col">
              {themes.map((th, i) => {
                const row = stats.per.get(th.value);
                if (!row) return null;
                const showSection = th.section !== themes[i - 1]?.section;
                return (
                  <Fragment key={th.value}>
                    {showSection && (
                      <li className="pb-1 pt-3 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">{th.section}</li>
                    )}
                    <li>
                      <button
                        type="button"
                        onClick={() => onPickTheme(th.value)}
                        aria-label={`${th.label}: ${fmt(s.rowLabel, { a: row.answered, n: row.total, p: pct(row.right, row.answered) })}`}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-xl py-2 pr-2 text-left transition-colors hover:bg-sunken sm:grid-cols-[minmax(0,190px)_1fr_auto] ${
                          th.depth ? "pl-6" : "pl-2"
                        }`}
                      >
                        <span className={`truncate text-sm ${th.depth ? "font-semibold" : "font-extrabold"}`}>{th.label}</span>
                        <span className="col-span-2 row-start-2 flex h-2 overflow-hidden rounded-full bg-line sm:col-span-1 sm:col-start-2 sm:row-start-1">
                          <span className="bg-ok" style={{ width: `${pct(row.right, row.total)}%` }} />
                          <span className="bg-bad" style={{ width: `${pct(row.wrong, row.total)}%` }} />
                        </span>
                        <span className="col-start-2 row-start-1 whitespace-nowrap font-mono text-xs text-muted sm:col-start-3">
                          {row.answered}/{row.total}
                          {row.answered ? ` · ${pct(row.right, row.answered)}%` : ""}
                        </span>
                      </button>
                    </li>
                  </Fragment>
                );
              })}
            </ul>
          </div>
        </div>
      </Collapse>
    </div>
  );
}

/**
 * Avisa quantos conceitos estão em "Já domino" (fora dos flashcards) e em "Preciso revisar",
 * com um botão para voltar a mostrar cada conceito escondido.
 */
function LevelSummary({
  progress,
  concepts,
  focusedFilter,
  onChange,
}: {
  progress: Progress;
  concepts: DeckOption[];
  focusedFilter: string;
  onChange: () => void;
}) {
  const { dict } = useDict();
  const t = dict.level;
  const [open, setOpen] = useState(false);
  const label = (key: string) => concepts.find((c) => c.value === key)?.label ?? key;
  const known = new Set(concepts.map((c) => c.value));
  const hidden = Object.keys(progress.concepts).filter((k) => known.has(k) && progress.concepts[k]?.level === "domino");
  const focus = Object.keys(progress.concepts).filter((k) => known.has(k) && progress.concepts[k]?.level === "revisar");

  function show(keys: string[]) {
    keys.forEach((k) => setConceptLevel(k, "normal"));
    onChange();
  }

  if (focusedFilter && hidden.includes(focusedFilter)) {
    return <p className="rounded-2xl bg-ok-soft px-4 py-3 text-sm text-ok">{t.hiddenInFilter}</p>;
  }
  if (!hidden.length && !focus.length) return null;

  return (
    <div className="flex flex-col gap-2">
      {focus.length > 0 && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-warn" />
          {focus.length === 1 ? t.focusOne : fmt(t.focusMany, { n: focus.length })}
        </p>
      )}
      {hidden.length > 0 && (
        <div className="rounded-[22px] border-[1.5px] border-line bg-surface">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="flex min-h-12 w-full items-center gap-2 rounded-[22px] px-4 text-left text-sm text-muted transition-colors hover:bg-sunken"
          >
            <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-ok" />
            <span className="min-w-0 flex-1">{hidden.length === 1 ? t.hiddenOne : fmt(t.hiddenMany, { n: hidden.length })}</span>
            <ChevronRight size={16} className={`shrink-0 ${chevronMotion} ${open ? "-rotate-90" : "rotate-90"}`} />
          </button>
          <Collapse open={open}>
            <ul className="flex flex-col gap-1 px-2 pb-3">
              {hidden.map((k) => (
                <li key={k} className="flex items-center gap-2 rounded-xl px-2 py-1">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{label(k)}</span>
                  <button
                    type="button"
                    onClick={() => show([k])}
                    className="h-11 shrink-0 rounded-full border-[1.5px] border-line px-4 text-sm font-bold transition-colors hover:bg-sunken"
                  >
                    {t.showAgain}
                  </button>
                </li>
              ))}
              {hidden.length > 1 && (
                <li className="px-2 pt-1">
                  <button type="button" onClick={() => show(hidden)} className="h-11 rounded-full px-2 text-sm font-bold text-accent">
                    {t.showAllAgain}
                  </button>
                </li>
              )}
            </ul>
          </Collapse>
        </div>
      )}
    </div>
  );
}

/** Fim da sessão: a nuvem dá um pulinho e solta faíscas. Quem só pulou os cards vê a nuvem parada. */
function DoneMascot({ cheer }: { cheer: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!cheer) return;
    const id = setTimeout(() => {
      if (!ref.current) return;
      react(ref.current, true);
      sparks(ref.current, true); // embaixo está o título
    }, 250);
    return () => clearTimeout(id);
  }, [cheer]);
  return (
    <span ref={ref} className="block">
      <Mascot mood="proud" size={170} />
    </span>
  );
}
