"use client";

import { useSyncExternalStore } from "react";

/**
 * Simulados em andamento e resultados, no localStorage deste navegador.
 * Como no progresso, toda leitura e escrita fica em try/catch.
 */

/** v2: em 29/12/2026 todas as questões foram trocadas por outras mais difíceis; as notas da v1 não valem para elas. */
const STORAGE_KEY = "saa-review:exams:v2";
const OLD_KEY = "saa-review:exams:v1";

/** Referência de aprovação: a prova real pede 720 de 1000 (nota ajustada, não é porcentagem exata). */
export const PASS_MARK = 0.72;
/** Mesmo ritmo da prova real: 130 minutos para 65 questões. */
export const MINUTES_PER_QUESTION = 2;

export type ExamMode = "treino" | "prova";

export interface ExamRun {
  mode: ExamMode;
  /** Questões desta rodada (todas, ou só as erradas). */
  ids: string[];
  /** Índices das alternativas marcadas. */
  answers: Record<string, number[]>;
  /** No treino: questões já respondidas, com a explicação aberta. */
  checked: string[];
  index: number;
  startedAt: number;
  finishedAt?: number;
}

export interface ExamRecord {
  run?: ExamRun;
  /** Última e melhor nota do simulado completo. */
  last?: { correct: number; total: number };
  best?: number;
}

export type ExamsState = Record<string, ExamRecord>;

const EMPTY: ExamsState = Object.freeze({}) as ExamsState;
let cache: ExamsState | null = null;
const listeners = new Set<() => void>();

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function validRun(run: unknown): run is ExamRun {
  return (
    isRecord(run) &&
    (run.mode === "treino" || run.mode === "prova") &&
    Array.isArray(run.ids) &&
    run.ids.length > 0 &&
    isRecord(run.answers) &&
    Object.values(run.answers).every(Array.isArray) &&
    Array.isArray(run.checked) &&
    typeof run.index === "number" &&
    typeof run.startedAt === "number"
  );
}

function readExams(): ExamsState {
  if (cache) return cache;
  const out: ExamsState = {};
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    if (isRecord(raw)) {
      for (const [slug, value] of Object.entries(raw)) {
        if (!isRecord(value)) continue;
        const rec = value as ExamRecord;
        out[slug] = {
          run: validRun(rec.run) ? rec.run : undefined,
          last: isRecord(rec.last) ? rec.last : undefined,
          best: typeof rec.best === "number" ? rec.best : undefined,
        };
      }
    }
  } catch {
    // Dados ilegíveis ou armazenamento bloqueado: começa do zero.
  }
  cache = out;
  return out;
}

export function updateExam(slug: string, fn: (rec: ExamRecord) => ExamRecord): void {
  const all = readExams();
  cache = { ...all, [slug]: fn(all[slug] ?? {}) };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Sem armazenamento disponível: vale só até fechar a aba.
  }
  listeners.forEach((l) => l());
}

export function clearExams(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(OLD_KEY);
  } catch {
    // sem armazenamento: basta zerar a memória
  }
  cache = {};
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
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

/** No HTML estático (antes de hidratar) é sempre vazio. */
export function useExams(): ExamsState {
  return useSyncExternalStore(subscribe, readExams, () => EMPTY);
}
