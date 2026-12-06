import { splitMarks } from "@/lib/marks";

/**
 * Plugin rehype: ==trecho== (mesma sintaxe do Obsidian) vira <mark>, o marca-texto.
 * Não mexe em código nem em diagramas. Roda antes do glossário, que continua
 * funcionando dentro do trecho marcado.
 */

interface Node {
  type: string;
  tagName?: string;
  value?: string;
  children?: Node[];
}

const SKIP = new Set(["code", "pre", "script", "style", "svg"]);

function walk(node: Node) {
  if (!node.children) return;
  const next: Node[] = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value?.includes("==")) {
      for (const p of splitMarks(child.value)) {
        next.push(
          p.mark
            ? { type: "element", tagName: "mark", children: [{ type: "text", value: p.text }] }
            : { type: "text", value: p.text },
        );
      }
      continue;
    }
    if (!(child.type === "element" && child.tagName && SKIP.has(child.tagName))) walk(child);
    next.push(child);
  }
  node.children = next;
}

export default function rehypeMarks() {
  return (tree: Node) => walk(tree);
}
