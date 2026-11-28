"use client";

import { useSyncExternalStore } from "react";
import type { Progress } from "@/types/content";

/**
 * Progresso salvo no localStorage deste navegador.
 * Toda leitura e escrita fica em try/catch: em aba anônima, com o
 * armazenamento bloqueado ou cheio, o site continua funcionando sem salvar.
 */

const STORAGE_KEY = "saa-review:progress:v1";

const EMPTY: Progress = Object.freeze({ version: 1, concepts: {}, cards: {} }) as Progress;

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function emptyProgress(): Progress {
  return { version: 1, concepts: {}, cards: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Aceita só o formato exportado por este site. */
export function parseProgress(value: unknown): Progress | null {
  if (!isRecord(value) || value.version !== 1) return null;
  if (!isRecord(value.concepts) || !isRecord(value.cards)) return null;
  const lv = value.lastVisited;
  return {
    version: 1,
    concepts: value.concepts as Progress["concepts"],
    cards: value.cards as Progress["cards"],
    lastVisited: isRecord(lv) && typeof lv.path === "string" ? (lv as Progress["lastVisited"]) : undefined,
  };
}

export function readProgress(): Progress {
  if (typeof window === "undefined") return EMPTY;
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = (raw && parseProgress(JSON.parse(raw))) || emptyProgress();
  } catch {
    cache = emptyProgress();
  }
  return cache;
}

export function writeProgress(next: Progress): void {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sem armazenamento disponível: o progresso vale só até fechar a aba.
  }
  listeners.forEach((l) => l());
}

export function updateProgress(fn: (current: Progress) => Progress): void {
  writeProgress(fn(readProgress()));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Progresso reativo. No HTML estático (antes de hidratar) é sempre vazio. */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, readProgress, () => EMPTY);
}

/** Apaga todo o progresso deste navegador (revisados, flashcards e "de onde parei"). */
export function clearProgress(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // sem armazenamento: basta zerar a memória
  }
  writeProgress(emptyProgress());
}
