"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDict } from "@/components/DictProvider";
import { fmt, href } from "@/lib/i18n";
import type { SearchItem } from "@/types/content";
import { SearchIcon } from "@/components/icons";

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Busca client-side por título e tag, num <dialog> nativo (Esc e foco já vêm prontos). */
export function SearchDialog({
  items,
  open,
  onClose,
}: {
  items: SearchItem[];
  open: boolean;
  onClose: () => void;
}) {
  const { lang, dict } = useDict();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setQuery("");
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]);

  const results = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return items.filter((it) => {
      const hay = normalize(`${it.title} ${it.tags.join(" ")} ${it.where}`);
      return words.every((w) => hay.includes(w));
    });
  }, [items, query]);

  function go(item: SearchItem) {
    onClose();
    router.push(href(lang, item.path));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={dict.search.title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto mt-[10vh] w-[min(620px,calc(100vw-32px))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-[#1e3a5f]/40"
    >
      <label className="flex h-16 items-center gap-3 border-b border-line px-5">
        <SearchIcon className="text-muted" />
        <span className="sr-only">{dict.search.placeholder}</span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          placeholder={dict.search.placeholder}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `search-opt-${active}` : undefined}
          className="h-full flex-1 bg-transparent text-[17px] outline-none placeholder:text-muted"
        />
        <span className="kbd">Esc</span>
      </label>

      <div className="max-h-[50vh] overflow-y-auto p-2">
        {!query && <p className="px-3 py-4 text-[15px] text-muted">{dict.search.typeToSearch}</p>}
        {query && results.length === 0 && (
          <p className="px-3 py-4 text-[15px] text-muted">{fmt(dict.search.empty, { q: query })}</p>
        )}
        {results.length > 0 && (
          <ul id="search-results" role="listbox" aria-label={dict.search.results}>
            {results.map((it, i) => (
              <li
                key={it.path}
                id={`search-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(it)}
                className={`flex cursor-pointer flex-col gap-0.5 rounded-2xl px-4 py-3 ${
                  i === active ? "bg-accent-soft" : ""
                }`}
              >
                <span className="font-display text-[16px] font-extrabold">{it.title}</span>
                <span className="text-[13px] text-muted">
                  {it.where}
                  {it.tags.length > 0 && <span className="font-mono"> · #{it.tags.join(" #")}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex gap-4 border-t border-line bg-sunken px-5 py-3 text-[12px] text-muted">
        <span>
          <span className="kbd">↑</span> <span className="kbd">↓</span> {dict.search.move}
        </span>
        <span>
          <span className="kbd">↵</span> {dict.search.open}
        </span>
        <span>
          <span className="kbd">Esc</span> {dict.search.close}
        </span>
      </div>
    </dialog>
  );
}
