"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useDict } from "@/components/DictProvider";
import { clearExams } from "@/lib/exams";
import { clearProgress } from "@/lib/progress";

/** "Limpar dados": apaga o progresso local. Fica no fim do painel ⋯ do header. */
export function ProgressActions() {
  const { dict } = useDict();
  const [done, setDone] = useState(false);
  const [asking, setAsking] = useState(false);

  return (
    <div className="flex flex-col gap-0.5">
      <p className="mx-3 mb-1 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">{dict.progress.title}</p>
      <p className="mx-3 mb-1 text-[13px] text-muted">{dict.progress.localOnly}</p>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-[15px] font-semibold text-bad hover:bg-sunken"
      >
        {dict.progress.clear}
      </button>
      <ConfirmDialog
        open={asking}
        danger
        title={dict.progress.clearTitle}
        text={dict.progress.clearText}
        confirmLabel={dict.progress.clearYes}
        cancelLabel={dict.progress.clearNo}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          clearProgress();
          clearExams();
          setDone(true);
        }}
      />
      {done && (
        <p role="status" className="mx-3 mt-1 text-sm font-bold text-ok">
          {dict.progress.cleared}
        </p>
      )}
    </div>
  );
}
