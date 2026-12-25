/**
 * Animação da troca de tema: o tema novo nasce no botão e se espalha pela página,
 * num círculo de borda esfumada.
 * Usa a View Transitions API: o navegador fotografa a página antes e depois, e a animação
 * revela a "foto" nova por cima da antiga. Sem suporte ou com `prefers-reduced-motion`, troca na hora.
 */

const DURATION = 1000;
/** Parte do círculo totalmente visível; o resto do raio é a borda esfumada. */
const SOLID = 0.6;

/** Troca em andamento: um clique novo encerra a anterior, e só a última limpa a classe do <html>. */
let current: ViewTransition | undefined;

/** `x` e `y` são o centro do botão na tela; `apply` troca o tema de fato. */
export function switchTheme(x: number, y: number, apply: () => void) {
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  let reveal: Animation | undefined;
  current?.skipTransition();
  root.classList.add("theme-switching");
  const transition = document.startViewTransition(async () => {
    apply();
    // Dá tempo de o React trocar o ícone do botão antes da "foto" nova.
    await new Promise((r) => setTimeout(r, 0));
  });
  current = transition;

  transition.ready
    .then(() => {
      // Distância até o canto mais longe: o raio que cobre a tela toda.
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const size = (radius * 2) / SOLID;
      const mask = `radial-gradient(closest-side, #000 ${SOLID * 100}%, transparent)`;
      reveal = root.animate(
        {
          maskImage: [mask, mask],
          maskRepeat: ["no-repeat", "no-repeat"],
          maskSize: ["0px 0px", `${size}px ${size}px`],
          maskPosition: [`${x}px ${y}px`, `${x - size / 2}px ${y - size / 2}px`],
        },
        { duration: DURATION, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {}); // animação interrompida: o tema já foi trocado
  transition.finished.finally(() => {
    reveal?.cancel(); // senão o estado final continuaria valendo na próxima troca
    if (current !== transition) return;
    current = undefined;
    root.classList.remove("theme-switching");
  });
}
