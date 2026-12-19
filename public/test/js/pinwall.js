// The pin wall: a past entry pressed out of about 2,000 pins. Dark lines stand proud, like ink,
// and the pointer pushes a soft dome out of the wall. Runs only while the canvas is on screen.
import * as THREE from 'three';

export function mountPinWall(canvas, list, { onShow, onPick, every = 4800 } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9b0aa', 1.1));
  const key = new THREE.DirectionalLight('#fff4e8', 2.6); key.position.set(-6, 5, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#e8f0ff', .6); rim.position.set(5, -2, 3); scene.add(rim);

  const COLS = 64, ROWS = 48, S = .1, N = COLS * ROWS, BW = COLS * S, BH = ROWS * S;
  const board = new THREE.Group(); scene.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(BW + .3, BH + .3, .12), new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: .8 }));
  back.position.z = -.06; board.add(back);
  const geo = new THREE.CylinderGeometry(S * .44, S * .44, 1, 10); geo.rotateX(Math.PI / 2); geo.translate(0, 0, -.5);
  const pins = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .55, metalness: .05 }), N);
  board.add(pins);
  const hit = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ visible: false })); hit.position.z = .3; board.add(hit);

  const from = new Float32Array(N), to = new Float32Array(N), cur = new Float32Array(N), push = new Float32Array(N);
  const cFrom = new Float32Array(N * 3).fill(.84), cTo = new Float32Array(N * 3).fill(.84);
  const col = new THREE.Color(), m = new THREE.Matrix4(), hsl = {};
  for (let i = 0; i < N; i++) { pins.setColorAt(i, col.setRGB(.84, .81, .78)); from[i] = to[i] = .04; }

  const cv = document.createElement('canvas'); cv.width = COLS; cv.height = ROWS;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const sample = img => {
    const r = img.width / img.height, R = COLS / ROWS;
    const sw = r > R ? img.height * R : img.width, sh = r > R ? img.height : img.width / R;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, COLS, ROWS);
    const d = g.getImageData(0, 0, COLS, ROWS).data, h = new Float32Array(N), c = new Float32Array(N * 3);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const k = (y * COLS + x) * 4, i = (ROWS - 1 - y) * COLS + x;
      col.setRGB(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, THREE.SRGBColorSpace);
      col.getHSL(hsl); col.setHSL(hsl.h, Math.min(1, hsl.s * 1.18), hsl.l);
      c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
      h[i] = .06 + (1 - (.3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]) / 255) * .42;
    }
    return { h, c };
  };
  const load = a => new Promise(res => { const im = new Image(); im.onload = () => res(sample(im)); im.onerror = () => res(null); im.src = `thumb/${a.id}.jpg`; });

  let idx = -1, T = 9, busy = false, timer, visible = false;
  const schedule = () => { clearTimeout(timer); if (!reduced && visible) timer = setTimeout(() => show(idx + 1), every); };
  async function show(n) {
    if (busy) return; busy = true;
    const next = (n + list.length) % list.length, s = await load(list[next]); busy = false; if (!s) return;
    idx = next;
    for (let i = 0; i < N; i++) { from[i] = cur[i]; to[i] = s.h[i]; }
    cFrom.set(cTo); cTo.set(s.c); T = 0;
    onShow?.(list[idx], idx, list.length); schedule();
  }

  // pointer
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let P = null, down = null;
  const local = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObject(hit)[0]; return h ? board.worldToLocal(h.point.clone()) : null; };
  let mx = 0, my = 0;
  canvas.addEventListener('pointermove', e => { P = local(e); canvas.style.cursor = P ? 'pointer' : 'default'; const r = canvas.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  canvas.addEventListener('pointerleave', () => { P = null; mx = my = 0; });
  canvas.addEventListener('pointerdown', e => down = { x: e.clientX, y: e.clientY });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && local(e) && idx >= 0) onPick?.(list[idx]); down = null; });

  // fit the board to the canvas
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const dist = 14; camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist, vw = vh * camera.aspect;
    board.scale.setScalar(Math.min(vw * .86 / BW, vh * .86 / BH));
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(layout).observe(canvas); layout();

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime; T += dt;
    const ry = -.22 + (reduced ? 0 : mx * .2), rx = .1 + (reduced ? 0 : my * .12);
    board.rotation.y += (ry - board.rotation.y) * .06; board.rotation.x += (rx - board.rotation.x) * .06;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      // a wave sweeps across: pins sink, then rise as the next picture
      const k = reduced ? 1 : Math.min(1, Math.max(0, (T - x / COLS * .9 - (ROWS - y) / ROWS * .25) / .7));
      const e = k < .5 ? 1 - 2 * k : 2 * k - 1, src = k < .5 ? cFrom : cTo;
      let h = .02 + (k < .5 ? from[i] : to[i]) * (e * e * (3 - 2 * e));
      pins.setColorAt(i, col.setRGB(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]));
      let p = 0;
      if (P) { const dx = (x - COLS / 2 + .5) * S - P.x, dy = (y - ROWS / 2 + .5) * S - P.y; p = .7 * Math.exp(-(dx * dx + dy * dy) / .28); }
      push[i] += (p - push[i]) * .14;
      h += push[i] + (reduced ? 0 : Math.sin(t * 1.3 + x * .25 + y * .18) * .006);
      cur[i] = h;
      m.makeTranslation((x - COLS / 2 + .5) * S, (y - ROWS / 2 + .5) * S, h); pins.setMatrixAt(i, m);
    }
    pins.instanceMatrix.needsUpdate = true; pins.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }
  // only draw while on screen; the first picture starts when the wall scrolls into view
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible) { clock.getDelta(); renderer.setAnimationLoop(frame); if (idx < 0) show(0); else schedule(); }
    else { renderer.setAnimationLoop(null); clearTimeout(timer); }
  }, { rootMargin: '120px' }).observe(canvas);

  return { next: () => show(idx + 1), prev: () => show(idx - 1) };
}
