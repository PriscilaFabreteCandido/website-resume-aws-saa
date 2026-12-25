import { useRouter } from "next/navigation";
import { useLayoutEffect } from "react";

/**
 * Animação da troca de idioma.
 * A página inteira dissolve de um idioma para o outro (View Transitions API) e, por cima dela, uma camada
 * temporária desenha letra a letra os textos curtos (títulos, menu, botões), que rolam como um caça-níquel.
 * O texto de verdade da página nunca é alterado: só fica invisível enquanto a camada está na frente.
 * Sem suporte no navegador ou com `prefers-reduced-motion`, a troca acontece na hora.
 */

interface Letter {
  el: HTMLSpanElement;
  char: string;
  delay: number;
}
interface Label {
  key: string;
  range: Range;
  letters: Letter[];
}

/** Onde estão os textos curtos. Parágrafos ficam de fora: neles a página só dissolve. */
const SHORT_TEXT = "header, aside, nav, footer, h1, h2, h3";
const SPREAD = 420; // ms entre a primeira e a última letra de um texto
const MAX_WAIT = 2000; // se a página nova demorar mais que isso, segue sem esperar

let running: { stop: () => void } | undefined;
let onArrive: (() => void) | undefined;

/** `onClick` do link de idioma: troca para `target` com animação. Fica no cabeçalho, que é remontado a cada idioma. */
export function useLangSwitch(lang: string, target: string) {
  const router = useRouter();
  // Avisa que a página do novo idioma já está na tela.
  useLayoutEffect(() => onArrive?.(), [lang]);

  return (e: React.MouseEvent) => {
    // Ctrl/⌘ + clique continua abrindo em outra aba; sem suporte à animação, o link navega normalmente.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !canAnimate()) return;
    e.preventDefault();
    switchLang(() => router.push(target));
  };
}

function canAnimate() {
  return (
    typeof document.startViewTransition === "function" &&
    typeof Highlight === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** `navigate` abre a mesma página no outro idioma. */
function switchLang(navigate: () => void) {
  running?.stop();
  const root = document.documentElement;
  const layer = document.createElement("div");
  layer.className = "lang-letters";
  layer.setAttribute("aria-hidden", "true");

  let stopped = false;
  const before = readLabels();
  before.forEach(draw);
  layer.append(...elements(before));
  document.body.append(layer);
  hide(before);
  root.classList.add("lang-switching");

  const transition = document.startViewTransition(async () => {
    const arrived = new Promise<void>((resolve) => {
      onArrive = resolve;
      setTimeout(resolve, MAX_WAIT);
    });
    navigate();
    await arrived;
    onArrive = undefined;
    // O Next ainda volta a rolagem para o topo depois de montar a página.
    await new Promise((r) => setTimeout(r, 40));
    if (stopped) return;

    const after = readLabels();
    const kept = new Set(before.map((l) => l.key).filter((k) => after.some((l) => l.key === k)));
    const leaving = before.filter((l) => !kept.has(l.key));
    const entering = after.filter((l) => !kept.has(l.key));
    entering.forEach(draw);
    layer.append(...elements(entering));
    hide(after);
    spin(leaving, entering);
  });

  const stop = () => {
    if (stopped) return;
    stopped = true;
    transition.skipTransition();
    layer.remove();
    CSS.highlights.delete("lang-hidden");
    root.classList.remove("lang-switching");
    running = undefined;
  };
  running = { stop };
  transition.ready.catch(() => {});
  transition.finished
    .then(() => Promise.allSettled(layer.getAnimations({ subtree: true }).map((a) => a.finished)))
    .finally(stop);
}

/** Textos curtos que estão visíveis na tela agora. */
function readLabels(): Label[] {
  const labels: Label[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent || !node.data.trim() || !parent.closest(SHORT_TEXT) || parent.closest("p, svg, .sr-only, .lang-letters")) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width < 2 || box.bottom < 0 || box.top > innerHeight || box.right < 0 || box.left > innerWidth) continue;
    if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    labels.push({ key: `${node.data}|${Math.round(box.left)}|${Math.round(box.top)}`, range, letters: [] });
  }
  return labels;
}

/** Esconde os textos originais sem mexer neles (CSS Custom Highlight API). */
function hide(labels: Label[]) {
  CSS.highlights.set("lang-hidden", new Highlight(...labels.map((l) => l.range)));
}

const elements = (labels: Label[]) => labels.flatMap((l) => l.letters.map(({ el }) => el));

/**
 * Prepara a cópia de um texto, uma letra por elemento, na mesma posição.
 * Só mede: quem chama põe tudo na camada de uma vez, para o navegador não refazer o layout a cada letra.
 */
function draw(label: Label) {
  const node = label.range.startContainer as Text;
  const style = getComputedStyle(node.parentElement!);
  const look = ["color", "font-family", "font-size", "font-weight", "font-style", "text-transform"]
    .map((prop) => `${prop}:${style.getPropertyValue(prop)}`)
    .join(";");
  const chars = [...node.data];
  const step = Math.min(22, SPREAD / chars.length);
  const range = document.createRange();
  let offset = 0;
  for (const [i, char] of chars.entries()) {
    range.setStart(node, offset);
    offset += char.length;
    range.setEnd(node, offset);
    if (!char.trim()) continue;
    const box = range.getClientRects()[0];
    if (!box?.width) continue;
    const el = document.createElement("span");
    el.textContent = char;
    el.style.cssText = `${look};left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;line-height:${box.height}px`;
    label.letters.push({ el, char, delay: i * step });
  }
}

/** Caça-níquel: cada letra é um rolinho que corre para cima; todos partem juntos e param da esquerda para a direita. */
function spin(leaving: Label[], entering: Label[]) {
  const random = (from: string) => from[Math.floor(Math.random() * from.length)];
  const lookalike = (char: string) => {
    if (/\d/.test(char)) return random("0123456789");
    const c = random("abcdefghknopqrsuvxyz");
    return char === char.toLowerCase() ? c : c.toUpperCase();
  };
  /** Vira uma janelinha da altura de uma linha, com a fita de letras correndo por dentro. */
  const roll = (el: HTMLElement, rows: string[], duration: number) => {
    const reel = document.createElement("span");
    reel.className = "lang-reel";
    reel.textContent = rows.join("\n");
    el.replaceChildren(reel);
    el.style.overflow = "visible clip";
    const end = -(rows.length - 1) * parseFloat(el.style.height);
    reel.animate(
      { transform: ["translate(-50%, 0)", `translate(-50%, ${end}px)`] },
      { duration, easing: "cubic-bezier(0.25, 0.6, 0.3, 1)", fill: "both" },
    );
  };
  for (const { el, char } of leaving.flatMap((l) => l.letters)) roll(el, [char, " "], 160);
  for (const { el, char, delay } of entering.flatMap((l) => l.letters)) {
    const extra = 5 + Math.round(delay / 70);
    roll(el, [" ", ...Array.from({ length: extra }, () => lookalike(char)), char], 600 + delay * 1.3);
  }
}
