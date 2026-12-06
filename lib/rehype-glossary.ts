import { splitGlossary } from "@/lib/glossary";

/**
 * Plugin rehype: na primeira vez que um termo do glossário aparece no texto da página,
 * troca por <abbr data-term="...">, que o MDX renderiza como <Term> (balão com a explicação).
 * Não mexe em títulos, links, código e diagramas.
 */

interface Node {
  type: string;
  tagName?: string;
  value?: string;
  children?: Node[];
  properties?: Record<string, unknown>;
}

const SKIP = new Set(["th", "h1", "h2", "h3", "h4", "h5", "h6", "a", "code", "pre", "abbr", "script", "style", "svg"]);

function walk(node: Node, seen: Set<string>) {
  if (!node.children) return;
  const next: Node[] = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value) {
      const parts = splitGlossary(child.value, seen);
      if (parts.length === 1 && typeof parts[0] === "string") {
        next.push(child);
        continue;
      }
      for (const p of parts) {
        if (typeof p === "string") next.push({ type: "text", value: p });
        else
          next.push({
            type: "element",
            tagName: "abbr",
            properties: { dataTerm: p.text },
            children: [{ type: "text", value: p.text }],
          });
      }
      continue;
    }
    if (!(child.type === "element" && child.tagName && SKIP.has(child.tagName))) walk(child, seen);
    next.push(child);
  }
  node.children = next;
}

export default function rehypeGlossary() {
  return (tree: Node) => {
    walk(tree, new Set());
  };
}
