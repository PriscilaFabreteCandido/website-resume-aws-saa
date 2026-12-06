/**
 * Marca-texto.
 *  - `==texto==` (mesma sintaxe do Obsidian) marca o trecho, nas páginas e nos flashcards.
 *  - No verso do flashcard, a resposta é marcada sozinha: o trecho antes dos dois-pontos
 *    (“gp3: SSD de uso geral…” → gp3), ou o “Sim”/“Não” do começo.
 */

export interface MarkPart {
  text: string;
  mark: boolean;
}

export const MARK_RE = /==([^=\n]+?)==/g;

/** Divide o texto nos trechos com ==...== . */
export function splitMarks(text: string): MarkPart[] {
  const out: MarkPart[] = [];
  let last = 0;
  for (const m of text.matchAll(MARK_RE)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index), mark: false });
    out.push({ text: m[1], mark: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), mark: false });
  return out;
}

const balanced = (s: string) => (s.match(/\(/g)?.length ?? 0) === (s.match(/\)/g)?.length ?? 0);
const YES_NO = /^(Sim|Não|Yes|No)(?=[.,])/;

/** Quanto do começo do verso é a resposta (0 = nada a marcar). */
export function answerLength(back: string): number {
  const colon = /^([^:]{1,48}?):\s/.exec(back);
  if (colon) {
    let ans = colon[1];
    const dot = ans.indexOf(". ");
    if (dot > 0) ans = ans.slice(0, dot);
    if (balanced(ans) && !/\bex\.?$/i.test(ans) && !/\be\.g\.?$/i.test(ans)) return ans.length;
  }
  const yn = YES_NO.exec(back);
  return yn ? yn[1].length : 0;
}

/** Partes do verso: ==...== se houver; senão, a resposta automática. */
export function backMarks(back: string): MarkPart[] {
  if (/==[^=\n]+?==/.test(back)) return splitMarks(back);
  const n = answerLength(back);
  return n ? [{ text: back.slice(0, n), mark: true }, { text: back.slice(n), mark: false }] : [{ text: back, mark: false }];
}
