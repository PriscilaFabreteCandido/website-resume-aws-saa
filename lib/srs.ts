import type { CardState, Rating } from "@/types/content";

/**
 * Repetição espaçada no estilo Leitner, com 5 caixas.
 * Intervalo (em dias) de cada caixa:      caixa 1  2  3  4   5
 */
export const BOX_INTERVALS = [0, 1, 2, 4, 8, 16];
export const MAX_BOX = 5;

/** Data local no formato AAAA-MM-DD. */
export function today(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return today(date);
}

/** Card nunca estudado também conta como "para revisar hoje". */
export function isDue(state: CardState | undefined, day: string): boolean {
  return !state || state.due <= day;
}

/** Quantos dias até o card voltar, para cada resposta. */
export function previewDays(state: CardState | undefined, rating: Rating): number {
  const box = state?.box ?? 1;
  switch (rating) {
    case 0:
      return 0;
    case 1:
      return 1;
    case 2:
      return BOX_INTERVALS[Math.min(MAX_BOX, box + 1)];
    case 3:
      return BOX_INTERVALS[Math.min(MAX_BOX, box + 2)];
  }
}

/**
 * Errei   → volta para a caixa 1 e vence hoje.
 * Difícil → fica na mesma caixa e volta amanhã.
 * Bom     → sobe uma caixa.
 * Fácil   → sobe duas caixas.
 */
export function nextState(state: CardState | undefined, rating: Rating, day: string): CardState {
  const box = state?.box ?? 1;
  let nextBox = box;
  if (rating === 0) nextBox = 1;
  if (rating === 2) nextBox = Math.min(MAX_BOX, box + 1);
  if (rating === 3) nextBox = Math.min(MAX_BOX, box + 2);
  return {
    box: nextBox,
    due: addDays(day, previewDays(state, rating)),
    lastRating: rating,
    lapses: (state?.lapses ?? 0) + (rating === 0 ? 1 : 0),
    reviews: (state?.reviews ?? 0) + 1,
    lastReviewed: day,
  };
}
