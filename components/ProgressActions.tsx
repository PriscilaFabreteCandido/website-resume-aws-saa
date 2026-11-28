"use client";

import { useRef, useState } from "react";
import { useDict } from "@/components/DictProvider";
import { clearProgress, exportProgress, importProgress } from "@/lib/progress";

/** Exportar, importar e limpar o progresso local. Fica no fim do painel ⋯ do header. */
export function ProgressActions() {
  const { dict } = useDict();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm(dict.progress.confirmImport)) return;
    const ok = await importProgress(file);
    setMessage({ ok, text: ok ? dict.progress.imported : dict.progress.importError });
  }

  const item = "flex min-h-11 w-full items-center rounded-xl px-3 text-left text-[15px] font-semibold hover:bg-sunken";

  return (
    <div className="flex flex-col gap-0.5">
      <p className="mx-3 mb-1 font-display text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted">{dict.progress.title}</p>
      <p className="mx-3 mb-1 text-[13px] text-muted">{dict.progress.localOnly}</p>
      <button type="button" onClick={exportProgress} className={`${item} text-ink`}>
        {dict.progress.export}
      </button>
      <button type="button" onClick={() => fileRef.current?.click()} className={`${item} text-ink`}>
        {dict.progress.import}
      </button>
      <button
        type="button"
        onClick={() => {
          if (!window.confirm(dict.progress.confirmClear)) return;
          clearProgress();
          setMessage({ ok: true, text: dict.progress.cleared });
        }}
        className={`${item} text-bad`}
      >
        {dict.progress.clear}
      </button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      {message && (
        <p role="status" className={`mx-3 mt-1 text-sm font-bold ${message.ok ? "text-ok" : "text-bad"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
