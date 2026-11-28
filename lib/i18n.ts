import pt from "@/dictionaries/pt.json";
import en from "@/dictionaries/en.json";
import type { Locale } from "@/types/content";

export const locales: Locale[] = ["pt", "en"];
export const defaultLocale: Locale = "pt";

export type Dictionary = typeof pt;

const dictionaries: Record<Locale, Dictionary> = { pt, en: en as Dictionary };

export function isLocale(value: string): value is Locale {
  return (locales as string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** `/saa/security/` + `en` -> `/en/saa/security/` */
export function href(locale: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${clean}`;
}

/** Troca o idioma de um pathname mantendo a página atual. */
export function swapLocale(pathname: string, to: Locale): string {
  const parts = pathname.split("/");
  if (parts.length > 1 && isLocale(parts[1])) {
    parts[1] = to;
    return parts.join("/") || `/${to}/`;
  }
  return `/${to}/`;
}

/** Substitui `{chave}` pelos valores. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Escolhe a forma singular ou plural. */
export function plural(n: number, one: string, many: string): string {
  return fmt(n === 1 ? one : many, { n });
}

export function formatDate(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(locale === "pt" ? "pt-BR" : "en-US", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
