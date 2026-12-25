"use client";

import { useEffect, useId, useRef } from "react";
import { Mascot } from "@/components/Mascot";

/**
 * Janela de confirmação do site, no lugar do `window.confirm` do navegador.
 * É um <dialog> nativo, como o da busca: Esc, foco e fundo escurecido já vêm prontos.
 * Fechar de qualquer jeito (Esc, clique fora, botão de voltar) conta como "não".
 */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Botão vermelho, para o que não dá para desfazer. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // O foco começa na opção segura: um Enter sem querer não apaga nada.
      cancelRef.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // Com a janela aberta, os atalhos da página não ouvem o teclado: sem isso, o Esc fecharia também
  // o menu ⋯ e a "/" abriria a busca por cima. Esc, Tab e Enter da própria janela são do navegador.
  useEffect(() => {
    if (!open) return;
    const stop = (e: KeyboardEvent) => e.stopPropagation();
    window.addEventListener("keydown", stop, true);
    return () => window.removeEventListener("keydown", stop, true);
  }, [open]);

  const button = "inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 py-2 font-display font-extrabold sm:w-auto";
  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onCancel}
      onClick={(e) => {
        if (e.target === dialogRef.current) onCancel();
      }}
      className={
        "m-auto w-[min(440px,calc(100vw-32px))] rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl " +
        "translate-y-3 scale-95 opacity-0 transition-[opacity,translate,scale,display,overlay] transition-discrete duration-200 ease-out " +
        "open:translate-y-0 open:scale-100 open:opacity-100 starting:open:translate-y-3 starting:open:scale-95 starting:open:opacity-0 " +
        "backdrop:bg-[#1e3a5f]/0 backdrop:transition-[background-color,display,overlay] backdrop:transition-discrete backdrop:duration-200 " +
        "open:backdrop:bg-[#1e3a5f]/40 starting:open:backdrop:bg-[#1e3a5f]/0 motion-reduce:transition-none motion-reduce:backdrop:transition-none"
      }
    >
      <div className="flex flex-col items-center gap-3 px-6 pb-6 pt-7 text-center">
        <Mascot mood="curious" size={120} />
        <h2 id={`${id}-title`} className="font-display text-[22px] font-extrabold leading-tight">
          {title}
        </h2>
        <p id={`${id}-text`} className="text-[16px] font-normal leading-relaxed text-muted">
          {text}
        </p>
        <div className="mt-3 flex w-full flex-col gap-2.5 sm:flex-row-reverse sm:justify-center">
          <button type="button" onClick={onConfirm} className={`${button} ${danger ? "bg-bad text-surface" : "bg-cta text-on-cta"}`}>
            {confirmLabel}
          </button>
          <button ref={cancelRef} type="button" onClick={onCancel} className={`${button} border-2 border-ink bg-surface text-ink`}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
