import type { ExamQuestion } from "@/types/content";

/** Certa só se marcou exatamente as alternativas certas (na prova real não há nota parcial). */
export function isRight(q: ExamQuestion, picked: number[] | undefined): boolean {
  if (!picked || picked.length !== q.picks) return false;
  return picked.every((i) => q.options[i]?.correct);
}
