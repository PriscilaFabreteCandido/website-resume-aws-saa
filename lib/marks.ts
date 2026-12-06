/**
 * Marca-texto: `==texto==` (mesma sintaxe do Obsidian) marca o trecho nas páginas.
 * Nos flashcards não há marca-texto (pedido do usuário): o ==...== é só removido.
 */

export interface MarkPart {
  text: string;
  mark: boolean;
}

const MARK_RE = /==([^=\n]+?)==/g;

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

/** Tira os ==...== e deixa só o texto. */
export function stripMarks(text: string): string {
  return text.replace(MARK_RE, "$1");
}
