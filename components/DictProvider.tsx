"use client";

import { createContext, useContext } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/types/content";

const DictContext = createContext<{ lang: Locale; dict: Dictionary } | null>(null);

export function DictProvider({
  lang,
  dict,
  children,
}: {
  lang: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  return <DictContext.Provider value={{ lang, dict }}>{children}</DictContext.Provider>;
}

/** Idioma atual e textos da interface, em Client Components. */
export function useDict() {
  const ctx = useContext(DictContext);
  if (!ctx) throw new Error("useDict precisa estar dentro de <DictProvider>");
  return ctx;
}
