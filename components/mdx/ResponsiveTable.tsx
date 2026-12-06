import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Tabela das páginas (Markdown) que vira cartões no celular.
 * No build, cada célula recebe `data-label` com o nome da sua coluna; o CSS em globals.css
 * (classe .resp-table, só em telas estreitas) esconde o cabeçalho e mostra “coluna: valor”.
 * No desktop nada muda.
 */

type El = ReactElement<{ children?: ReactNode }>;

function elements(node: ReactNode): El[] {
  return Children.toArray(node).filter(isValidElement) as El[];
}

/** Texto puro de um pedaço da árvore (para o rótulo da coluna). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf((node as El).props.children);
  return "";
}

export function ResponsiveTable({ children }: { children?: ReactNode }) {
  const parts = elements(children);
  const head = parts.find((p) => p.type === "thead");
  const headerRow = head ? elements(head.props.children)[0] : undefined;
  const labels = headerRow ? elements(headerRow.props.children).map((th) => textOf(th.props.children).trim()) : [];

  const tagged = parts.map((part) => {
    if (part.type !== "tbody") return part;
    const rows = elements(part.props.children).map((tr) => {
      const cells = elements(tr.props.children).map((td, i) =>
        // O conteúdo vai num <span> só: no celular a célula é um grid (rótulo | valor), e texto
        // misturado com elementos (negrito, termo do glossário) viraria várias linhas do grid.
        cloneElement(td as ReactElement<Record<string, unknown>>, { "data-label": labels[i] ?? "" }, <span>{td.props.children}</span>),
      );
      return cloneElement(tr, undefined, ...cells);
    });
    return cloneElement(part, undefined, ...rows);
  });

  return <table className="resp-table">{tagged}</table>;
}
