// The year of an entry: one painting travels a route from entry to jury, exhibition and charity auction,
// picking up a stamp at each stop. Drawn inside its own box; runs only while on screen.
export function mountJourney(box, list, { onPick } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p = box.querySelector('.route .line'), pd = box.querySelector('.route .done'), card = box.querySelector('.jcard');
  const stops = [...box.querySelectorAll('.stops li')], stamps = card.querySelectorAll('.stamps em');
  let pts = [], L = 0, at = [], k = 0, t0 = 0, run = false, raf = 0, phone = false;
  const D = 9000;

  function layout() {
    const w = box.clientWidth, h = box.clientHeight; phone = w < 640;
    pts = phone ? [[.05, .05], [.05, .31], [.05, .57], [.05, .8]] : [[.1, .66], [.37, .34], [.64, .66], [.9, .3]];
    const P = pts.map(([x, y]) => [x * w, y * h]);
    let d = `M${P[0][0]},${P[0][1]}`;
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      d += phone ? ` C${x0},${my} ${x1},${my} ${x1},${y1}` : ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    }
    p.setAttribute('d', d); pd.setAttribute('d', d); L = p.getTotalLength();
    at = P.map(([x, y]) => { let best = 0, bd = 1e9; for (let s = 0; s <= L; s += 4) { const q = p.getPointAtLength(s), dd = (q.x - x) ** 2 + (q.y - y) ** 2; if (dd < bd) { bd = dd; best = s; } } return best; });
    stops.forEach((li, i) => { li.style.left = P[i][0] + 'px'; li.style.top = P[i][1] + 'px'; li.style.setProperty('--ly', phone ? '30px' : `${Math.round(h * .76 - P[i][1])}px`); });
    if (!run) place(reduced ? at[3] : at[0], reduced ? 4 : 1);
  }
  function load() {
    const a = list[k % list.length]; card.querySelector('img').src = `art/${a.id}.jpg`;
    card.setAttribute('aria-label', `${a.title} by ${a.artist}. Open it in the 3D gallery.`); card.onclick = () => onPick?.(a);
  }
  function place(s, reached, now = 0) {
    const q = p.getPointAtLength(s), cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.transform = phone ? `translate(${box.clientWidth - cw - 6}px,${Math.min(box.clientHeight - ch, Math.max(0, q.y - ch / 2))}px) rotate(${Math.sin(now / 900) * 1.5}deg)`
      : `translate(${q.x - cw / 2}px,${q.y - ch - 22}px) rotate(${Math.sin(now / 900) * 1.5}deg)`;
    pd.style.strokeDasharray = `${s} ${L + 10}`;
    stamps.forEach((m, j) => m.classList.toggle('on', j < reached));
    stops.forEach((m, j) => m.classList.toggle('hit', j < reached));
  }
  function frame(now) {
    if (!run) return;
    const el = Math.max(0, now - t0), u = (el % D) / D;
    if (el >= D * (k + 1)) { k++; load(); }
    const n = stops.length, seg = 1 / (n - 1), i = Math.min(n - 2, Math.floor(u / seg)), f = (u - i * seg) / seg;
    const g = Math.min(1, Math.max(0, (f - .3) / .6)), e = g * g * (3 - 2 * g); // pause a beat at each stop
    const s = at[i] + (at[i + 1] - at[i]) * e;
    place(s, s >= at[n - 1] - 1 ? n : i + (e >= 1 ? 2 : 1), now);
    raf = requestAnimationFrame(frame);
  }
  load();
  new ResizeObserver(layout).observe(box);
  if (!reduced) new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !run) { run = true; t0 = performance.now() - (k * D); raf = requestAnimationFrame(frame); }
    else if (!en.isIntersecting && run) { run = false; cancelAnimationFrame(raf); }
  }, { threshold: .15 }).observe(box);
}
