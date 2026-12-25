/**
 * Pequenas comemorações: confete, faíscas e a reação da alternativa certa ou errada.
 * Respondem sempre a algo que a pessoa acabou de fazer, nunca ao carregar a página, e não fazem nada com `prefers-reduced-motion`.
 */

const COLORS = ["#ff8fa0", "#ffd66b", "#8ccbea", "#c7b8ff", "#6fd6a8"];

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Piece {
  x: number;
  y: number;
  vx: number; // px por segundo
  vy: number;
  size: number;
  color: string;
  round: boolean;
  angle: number;
  spin: number;
  life: number; // segundos
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Um leque de pedacinhos saindo de (x, y). `aim` e `spread` em graus; -90 é para cima. */
function burst(x: number, y: number, o: { count: number; aim: number; spread: number; speed: [number, number]; size: [number, number]; life: [number, number] }): Piece[] {
  return Array.from({ length: o.count }, (_, i) => {
    const a = ((o.aim + between(-o.spread / 2, o.spread / 2)) * Math.PI) / 180;
    const v = between(...o.speed);
    return {
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      size: between(...o.size),
      color: COLORS[i % COLORS.length],
      round: i % 3 === 0,
      angle: between(0, Math.PI * 2),
      spin: between(-9, 9),
      life: between(...o.life),
    };
  });
}

/** Desenha os pedacinhos numa camada por cima da página, que não recebe cliques e some no fim. */
function play(pieces: Piece[], gravity: number, drag: number) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:70;pointer-events:none";
  document.body.append(canvas);

  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const t = Math.max(0, now - start) / 1000;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    let alive = false;
    for (const p of pieces) {
      if (t >= p.life) continue;
      alive = true;
      const slow = Math.exp(-drag * dt);
      p.vx *= slow;
      p.vy = p.vy * slow + gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.life - t) / 0.4);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.beginPath();
      if (p.round) ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      // A altura oscila: parece papel virando no ar.
      else ctx.rect(-p.size / 2, -p.size / 2, p.size, p.size * (0.25 + 0.75 * Math.abs(Math.cos(p.angle * 1.7))));
      ctx.fill();
      ctx.restore();
    }
    if (alive) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/** Acertou tudo: dois canhões de confete, um em cada canto de baixo da tela. */
export function confetti() {
  if (calm()) return;
  // A força acompanha a altura da tela, para o confete chegar perto do topo no celular e no computador.
  const force = Math.sqrt(innerHeight / 800);
  const shape = {
    count: innerWidth < 640 ? 55 : 90,
    spread: 50,
    speed: [700 * force, 1900 * force] as [number, number],
    size: [7, 13] as [number, number],
    life: [2, 3.2] as [number, number],
  };
  play([...burst(0, innerHeight, { ...shape, aim: -65 }), ...burst(innerWidth, innerHeight, { ...shape, aim: -115 })], 900, 1.4);
}

/** Faíscas pequenas que saem da borda de um elemento para fora, sem cobrir o texto dele. `onlyTop`: só para cima. */
export function sparks(el: Element, onlyTop = false) {
  if (calm()) return;
  const box = el.getBoundingClientRect();
  const count = 18;
  const pieces = Array.from({ length: count }, (_, i) => {
    const side = i % 2 && !onlyTop ? 1 : -1; // metade em cima, metade embaixo
    const along = (i + 0.5) / count; // 0 = ponta esquerda, 1 = ponta direita
    const x = box.left + box.width * along;
    const y = side < 0 ? box.top : box.bottom;
    const aim = side * (90 - (along - 0.5) * 100);
    const [piece] = burst(x, y, { count: 1, aim, spread: 20, speed: [130, 260], size: [5, 8], life: [0.5, 0.85] });
    return { ...piece, color: COLORS[i % COLORS.length], round: i % 3 === 0 };
  });
  play(pieces, 120, 2.5);
}

/** Reação da alternativa marcada: a certa dá um pulinho, a errada treme de leve. */
export function react(el: Element, right: boolean) {
  if (calm()) return;
  if (right) {
    el.animate(
      { transform: ["none", "translateY(-6px) scale(1.02)", "translateY(0) scale(0.995)", "none"] },
      { duration: 420, easing: "ease-out" },
    );
  } else {
    el.animate(
      { transform: [0, -6, 5, -4, 2, 0].map((x) => `translateX(${x}px)`) },
      { duration: 380, easing: "ease-out" },
    );
  }
}
