"use client";

import { useState, type ReactNode } from "react";

/**
 * Painel que abre e fecha com a mesma animação no site inteiro (altura + opacidade).
 * Quem usa controla o `open` e desenha o botão, com `aria-expanded` e a setinha (`chevronMotion`).
 * - Fechado, o conteúdo sai da página: links escondidos não são pré-carregados nem recebem foco.
 * - O que já começa aberto (ex.: o caminho atual no menu) aparece sem animar.
 * - Com `prefers-reduced-motion`, abre e fecha na hora.
 */
export function Collapse({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [moving, setMoving] = useState(false);
  if (prevOpen !== open) {
    setPrevOpen(open);
    setMoving(true);
  }

  if (!open && !moving) return null;
  return (
    <div
      id={id}
      inert={!open}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === "grid-template-rows") setMoving(false);
      }}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      } ${moving ? "starting:grid-rows-[0fr] starting:opacity-0" : ""}`}
    >
      {/* Só corta o conteúdo durante a animação, para não cortar o contorno de foco dos botões. */}
      <div className={`min-h-0 min-w-0 ${moving ? "overflow-hidden" : ""}`}>{children}</div>
    </div>
  );
}

/** Giro da setinha, no mesmo ritmo do painel. */
export const chevronMotion = "transition-transform duration-300 ease-out motion-reduce:transition-none";
