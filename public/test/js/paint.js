// Paint for the page: splats, brush-stroke highlights, drips, and a small burst when a button is pressed.
// Everything is drawn from a seed, so each splat looks hand-thrown but stays the same on every visit.
//   <i class="splat" data-c="gold" data-seed="4" style="--s:220px;left:-60px;top:20%"></i>
//   <span class="brush" data-c="green">word</span>
//   <i class="drips" data-c="#ebe5e3" data-seed="2"></i>
export const PAINT = { green: '#0f7d45', gold: '#f0b429', red: '#ee4f46', blue: '#2f6fd0', pink: '#e8336f', teal: '#1aa39a', ink: '#2b2622', sky: '#93cdf2', mint: '#8fdbb3',
  // the logo's own colours
  orange: '#f7931e', red2: '#ee4f46', magenta: '#e8336f', navy: '#23275a', peach: '#fbc48a' };
const col = c => PAINT[c] || c || PAINT.green;

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s ^ (s << 13)) >>> 0, s = (s ^ (s >>> 17)) >>> 0, s = (s ^ (s << 5)) >>> 0) % 100000) / 100000; }

// a closed smooth path through points (Catmull-Rom as cubic Bezier)
function smooth(P) {
  const n = P.length; let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

// one splat in a -60..60 box: a body with a few thrown arms, and droplets around it
export function splatSVG(seed, colour) {
  const R = rng(seed + 7), P = [], n = 22, dots = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (R() - .5) * .18;
    let r = 24 * (.78 + R() * .3);
    if (R() < .26) { // an arm: out, a narrow neck, then back
      const L = r * (1.35 + R() * .55);
      P.push([Math.cos(a - .07) * r * 1.05, Math.sin(a - .07) * r * 1.05], [Math.cos(a) * L, Math.sin(a) * L], [Math.cos(a + .07) * r * 1.05, Math.sin(a + .07) * r * 1.05]);
      const D = L + 4 + R() * 8; dots.push([Math.cos(a) * D, Math.sin(a) * D, 1.4 + R() * 2.6]);
    } else P.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2, D = 34 + R() * 22; dots.push([Math.cos(a) * D, Math.sin(a) * D, .8 + R() * 2.8]); }
  const c = col(colour);
  return `<svg viewBox="-60 -60 120 120" aria-hidden="true" focusable="false"><path d="${smooth(P)}" fill="${c}"/>${dots.map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}"/>`).join('')}</svg>`;
}

// a dry-brush stroke 200 x 40, ragged on both edges, with a few bristle gaps
export function strokeSVG(seed, colour) {
  const R = rng(seed + 31), top = [], bot = [], n = 16;
  for (let i = 0; i <= n; i++) { const x = 4 + (i / n) * 192, taper = Math.sin((i / n) * Math.PI) ** .35; top.push([x, 20 - 13 * taper + (R() - .5) * 4]); bot.push([x, 20 + 13 * taper + (R() - .5) * 4]); }
  const pts = [[0, 19], ...top, [200, 21], ...bot.reverse()];
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
  const gaps = Array.from({ length: 4 }, () => { const y = 12 + R() * 16, x = 30 + R() * 120; return `<path d="M${x.toFixed(0)},${y.toFixed(1)}h${(30 + R() * 50).toFixed(0)}" stroke="#000" stroke-width="${(.8 + R() * 1.2).toFixed(1)}" stroke-linecap="round"/>`; }).join('');
  const id = 'bm' + seed;
  return `<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" focusable="false"><mask id="${id}"><rect width="200" height="40" fill="#fff"/>${gaps}</mask><path d="${d}" fill="${col(colour)}" mask="url(#${id})"/></svg>`;
}

// paint running down from the top edge of a band
export function dripsSVG(seed, colour) {
  const R = rng(seed + 53); let d = 'M0,0H1000V10';
  let x = 1000;
  while (x > 0) {
    const w = 14 + R() * 26, long = R() < .35, h = long ? 30 + R() * 50 : 10 + R() * 12;
    const x1 = Math.max(0, x - w);
    d += `L${(x - 3).toFixed(0)},10C${(x - 3).toFixed(0)},${h.toFixed(0)} ${(x1 + 3).toFixed(0)},${h.toFixed(0)} ${(x1 + 3).toFixed(0)},10`;
    x = x1 - (8 + R() * 40);
    if (x > 0) d += `L${x.toFixed(0)},10`;
  }
  d += 'L0,10Z';
  return `<svg viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${d}" fill="${col(colour)}"/></svg>`;
}

export function paintPage(root = document) {
  let n = 0;
  root.querySelectorAll('.splat:not([data-done])').forEach(el => { el.innerHTML = splatSVG(+el.dataset.seed || ++n * 3, el.dataset.c); el.dataset.done = ''; });
  root.querySelectorAll('.brush:not([data-done])').forEach(el => { el.insertAdjacentHTML('beforeend', strokeSVG(+el.dataset.seed || ++n * 5, el.dataset.c)); el.dataset.done = ''; });
  root.querySelectorAll('.drips:not([data-done])').forEach(el => { el.innerHTML = dripsSVG(+el.dataset.seed || ++n, el.dataset.c); el.dataset.done = ''; });
}

// pressing a button throws a little paint from the pointer
const BURST = ['orange', 'red', 'pink', 'navy'];
let burstN = 0;
export function paintBursts(selector = '.btn') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  addEventListener('pointerdown', e => {
    if (!e.target.closest(selector)) return;
    const el = document.createElement('i'), s = 90;
    el.className = 'burst'; el.innerHTML = splatSVG(100 + burstN, BURST[burstN++ % BURST.length]);
    el.style.cssText = `left:${e.clientX - s / 2}px;top:${e.clientY - s / 2}px;width:${s}px;height:${s}px;--r:${Math.round(Math.random() * 360)}deg`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 750);
  }, { passive: true });
}

// shared styles, added once
export const PAINT_CSS = `
.splat{position:absolute;display:block;width:var(--s,200px);aspect-ratio:1;pointer-events:none;z-index:0;transform:rotate(var(--r,0deg))}
.splat svg,.drips svg,.burst svg{display:block;width:100%;height:100%;overflow:visible}
.brush{position:relative;display:inline-block;isolation:isolate;white-space:nowrap}
.brush>svg{position:absolute;z-index:-1;left:-5%;width:110%;top:52%;height:.62em;transform:rotate(-1.5deg)}
.drips{position:absolute;left:0;right:0;top:-1px;height:clamp(40px,6vw,80px);pointer-events:none;z-index:1;display:block}
.burst{position:fixed;z-index:90;pointer-events:none;display:block;animation:burst .7s cubic-bezier(.2,.8,.3,1) forwards}
@keyframes burst{0%{transform:rotate(var(--r)) scale(.2);opacity:.95}60%{opacity:.85}100%{transform:rotate(var(--r)) scale(1.15);opacity:0}}
@media (prefers-reduced-motion: reduce){.burst{display:none}}
`;
export function addPaintCSS() { if (document.getElementById('paint-css')) return; const s = document.createElement('style'); s.id = 'paint-css'; s.textContent = PAINT_CSS; document.head.appendChild(s); }
