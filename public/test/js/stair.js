import * as THREE from 'three';
import { ARTWORKS } from './artworks.js';

/* ---------- the tower (metres): one spiral stair climbs the inside of a round wall ---------- */
const RW = 7.4, RI = 3.1, RV = 5.0;            // wall radius, inner rail, where you walk
const PER = 12, TURNS = Math.ceil(ARTWORKS.length / PER);
const RISE = 4.6, TAU = Math.PI * 2, EYE = 1.62; // height gained per full turn
const floorY = p => Math.max(0, RISE * p / TAU);
const TH0 = 0.62;                                 // angle of the first painting
const PH0 = 0.2, PH1 = TH0 + (ARTWORKS.length - 1) * TAU / PER + 0.9;
const roomName = i => `Level ${i + 1}`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const show = v => v == null || v === '' ? null : v;
const detail = a => { const p = [show(a.age) && `Age ${a.age}`, show(a.place), show(a.year)].filter(Boolean); return p.length ? p.join(' · ') : 'Age, place and year to come'; };

// twelve paintings to a turn, hung on the wall at eye height above the stair
const items = ARTWORKS.map((a, i) => {
  const th = TH0 + i * TAU / PER;
  return { ...a, i, th, room: Math.floor(i / PER), x: (RW - .07) * Math.cos(th), z: (RW - .07) * Math.sin(th), y: floorY(th) + 1.78, nx: -Math.cos(th), nz: -Math.sin(th) };
});

/* ---------- renderer ---------- */
const canvas = $('#view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { renderer = null; }
if (!renderer || !renderer.getContext()) { document.documentElement.classList.add('no-gl'); fallbackOnly(); }
else start();

function fallbackOnly() {
  buildList();
  $('#intro-go').textContent = 'See the artworks as a list';
  $('#intro-go').disabled = false;
  $('#intro-go').addEventListener('click', () => { $('#intro').hidden = true; openList(); });
  $('#load').textContent = 'This browser cannot show 3D, so the gallery opens as a list.';
}

function start() {
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene();
const BG = '#e2ddd9';
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 22, 60);
const camera = new THREE.PerspectiveCamera(64, 1, 0.05, 200);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight('#ffffff', '#d8d2cc', 1.9));
const sun = new THREE.DirectionalLight('#fff6ea', 1.5); sun.position.set(3, 80, 5); scene.add(sun);
const fill = new THREE.DirectionalLight('#eef3ff', 0.45); fill.position.set(-12, 14, -8); scene.add(fill);

const canvasTex = (w, h, draw, repeat) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const concrete = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8f8c88'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 120 + Math.random() * 70; g.fillStyle = `rgba(${v},${v + 2},${v + 1},.08)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  g.strokeStyle = 'rgba(60,62,62,.09)'; g.lineWidth = 1.5; g.strokeRect(0, 0, w, h);
}, [5, 5]);
const fade = canvasTex(4, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const wash = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * .38, 4, w / 2, h * .45, w / 2); gr.addColorStop(0, 'rgba(255,244,226,.32)'); gr.addColorStop(1, 'rgba(255,246,232,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

const wallMat = new THREE.MeshStandardMaterial({ color: '#f3f2ef', roughness: .95 });
const partMat = new THREE.MeshStandardMaterial({ color: '#eceae6', roughness: .95 });
const floorMat = new THREE.MeshStandardMaterial({ map: concrete, roughness: .55, metalness: 0 });
const ceilMat = new THREE.MeshBasicMaterial({ color: '#d9d6d2' });
const lightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const fadeMat = new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false });
const washMat = new THREE.MeshBasicMaterial({ map: wash, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const frameMat = new THREE.MeshStandardMaterial({ color: '#191919', roughness: .5 });
const matMat = new THREE.MeshBasicMaterial({ color: '#f4f3f0', toneMapped: false });
const textPlane = (w, h, px, draw) => {
  const t = canvasTex(Math.round(w * px), Math.round(h * px), draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
};
const FONT = '"Figtree", system-ui, sans-serif';

/* ---------- building ---------- */
const HT = floorY(PH1) + 5.5;
const wall = new THREE.Mesh(new THREE.CylinderGeometry(RW, RW, HT + 1, 128, 1, true), new THREE.MeshStandardMaterial({ color: '#f3f1ee', roughness: .95, side: THREE.BackSide }));
wall.position.y = HT / 2 - .5; scene.add(wall);
const ground = new THREE.Mesh(new THREE.CircleGeometry(RW, 96), floorMat); ground.rotation.x = -Math.PI / 2; scene.add(ground);
// the roof: a ring of ceiling round a big round skylight
const roof = new THREE.Mesh(new THREE.RingGeometry(RW * .62, RW, 96), ceilMat); roof.rotation.x = Math.PI / 2; roof.position.y = HT; scene.add(roof);
const oculus = new THREE.Mesh(new THREE.CircleGeometry(RW * .62, 96), lightMat); oculus.rotation.x = Math.PI / 2; oculus.position.y = HT + .02; scene.add(oculus);

// the stair: one wedge-shaped step, repeated all the way up
const STEPS = 32, dA = TAU / STEPS, rise = RISE / STEPS;
const shape = new THREE.Shape();
shape.absarc(0, 0, RW - .02, 0, dA + .006, false);
shape.absarc(0, 0, RI, dA + .006, 0, true);
const stepGeo = new THREE.ExtrudeGeometry(shape, { depth: .34, bevelEnabled: false, curveSegments: 6 });
stepGeo.rotateX(Math.PI / 2);   // shape lies flat, the slab hangs below its top face
const stepMat = new THREE.MeshStandardMaterial({ color: '#ebe6e0', roughness: .8 });
const nSteps = Math.ceil(PH1 / dA) + 1;
const steps = new THREE.InstancedMesh(stepGeo, stepMat, nSteps);
const dummy = new THREE.Object3D();
for (let k = 0; k < nSteps; k++) {
  const A = k * dA;
  dummy.position.set(0, floorY(A) + rise, 0); dummy.rotation.set(0, -A, 0); dummy.updateMatrix();
  steps.setMatrixAt(k, dummy.matrix);
}
scene.add(steps);
// the parapet along the open side, and its handrail
{
  const M = Math.ceil(PH1 / TAU * 140), pos = [], idx = [];
  for (let j = 0; j <= M; j++) {
    const t = j / M * PH1, c = Math.cos(t), s = Math.sin(t), y = floorY(t);
    pos.push(RI * c, y - .34 + rise, RI * s, RI * c, y + 1.02, RI * s);
    if (j) { const b = 2 * j; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#f6f4f1', roughness: .9, side: THREE.DoubleSide })));
  const pts = []; for (let j = 0; j <= M; j++) { const t = j / M * PH1; pts.push(new THREE.Vector3((RI - .02) * Math.cos(t), floorY(t) + 1.04, (RI - .02) * Math.sin(t))); }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), M * 2, .045, 8), new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: .5 })));
}
// a soft shadow line where the wall meets each step
{
  const M = Math.ceil(PH1 / TAU * 160), pos = [], uv = [], idx = [];
  for (let j = 0; j <= M; j++) {
    const t = j / M * PH1, c = Math.cos(t), s = Math.sin(t), y = floorY(t) + rise;
    pos.push((RW - .01) * c, y, (RW - .01) * s, (RW - .01) * c, y + .5, (RW - .01) * s); uv.push(0, 1, 0, 0);
    if (j) { const b = 2 * j; idx.push(b - 2, b, b - 1, b - 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
}
// the theme banner, hanging in the open middle and turning slowly
const banner = new THREE.Group();
for (const side of [0, Math.PI]) {
  const m = textPlane(3.6, 1.5, 200, (g, w, h) => {
    g.fillStyle = '#2b2622'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3eee9'; g.font = `700 ${h * .42}px ${FONT}`; g.textAlign = 'center'; g.fillText('Embrace', w / 2, h * .56);
    g.fillStyle = '#7fd3a6'; g.font = `600 ${h * .13}px ${FONT}`; g.fillText('the 2027 theme', w / 2, h * .8);
  });
  m.rotation.y = side; banner.add(m);
}
banner.position.y = floorY(TAU * 1.6) + 1.5; scene.add(banner);
{ const cable = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, HT - banner.position.y, 6), new THREE.MeshBasicMaterial({ color: '#3a3430' })); cable.position.y = (HT + banner.position.y) / 2 + .75; scene.add(cable); }
// a level number on the wall at the start of every turn
for (let r = 0; r < TURNS; r++) {
  const th = TH0 + r * TAU - TAU / PER / 2;
  const m = textPlane(1.6, .5, 200, (g, w, h) => { g.fillStyle = '#2b2622'; g.font = `600 ${h * .5}px ${FONT}`; g.textAlign = 'center'; g.fillText(roomName(r), w / 2, h * .66); });
  m.position.set((RW - .03) * Math.cos(th), floorY(th) + 3.05, (RW - .03) * Math.sin(th));
  m.rotation.y = Math.atan2(-Math.cos(th), -Math.sin(th));
  scene.add(m);
}

/* artworks */
const loader = new THREE.TextureLoader();
// paintings load in walking order, a few at a time; one you ask for jumps the queue
const queue = []; let busy = 0;
function pump() { while (busy < 6 && queue.length) { const a = queue.shift(); busy++; a.load(() => { busy--; pump(); }); } }
function want(a) { const i = queue.indexOf(a); if (i > 0) { queue.splice(i, 1); queue.unshift(a); } }
const clickables = [];
let loaded = 0;
const total = items.length;
const progress = () => {
  $('#load').textContent = loaded < total ? `Hanging artwork ${loaded} of ${total}` : `${total} artworks hung`;
  $('#bar').style.transform = `scaleX(${loaded / total})`;
  if (loaded >= 12) ready();
};
// the first room is enough to start; the rest keep hanging while you walk
const ready = () => { const b = $('#intro-go'); if (!b.disabled) return; b.disabled = false; b.textContent = 'Start climbing'; if (!$('#intro').hidden) b.focus(); };
setTimeout(ready, 5000);
progress();
items.forEach(a => {
  const r = a.w / a.h;
  const k = a.big ? 1.35 : 1, h = (r >= 1 ? 1.4 / r : 1.45) * k, w = h * r;
  const pad = 0.09, bw = 0.045, depth = 0.05;
  const grp = new THREE.Group();
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * pad + 2 * bw, h + 2 * pad + 2 * bw, depth), frameMat); fr.position.z = depth / 2; grp.add(fr);
  const mt = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * pad, h + 2 * pad), matMat); mt.position.z = depth + 0.001; grp.add(mt);
  const artMat = new THREE.MeshBasicMaterial({ color: '#d8d6d2', toneMapped: false });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), artMat); art.position.z = depth + 0.002; grp.add(art);
  const wl = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.4), washMat); wl.position.set(0, 0.35, 0.004); grp.add(wl);
  // placard
  const pl = textPlane(0.36, 0.19, 900, (g, W, H) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1c1c1c'; g.font = `600 ${H * .17}px ${FONT}`; g.fillText(a.title, W * .07, H * .27);
    g.font = `500 ${H * .14}px ${FONT}`; g.fillText(a.artist, W * .07, H * .5);
    g.fillStyle = '#6a6a66'; g.font = `400 ${H * .11}px ${FONT}`; g.fillText(detail(a), W * .07, H * .7);
    g.fillText(`${show(a.category) ? a.category + ' · ' : ''}No. ${String(a.n).padStart(2, '0')}`, W * .07, H * .87);
  });
  pl.position.set(w / 2 + pad + 0.32, -h / 2 + 0.05, 0.012); grp.add(pl);
  grp.position.set(a.x, a.y, a.z);
  grp.rotation.y = Math.atan2(a.nx, a.nz);
  scene.add(grp);
  art.userData.item = a; mt.userData.item = a; clickables.push(art, mt);
  a.mesh = art; a.size = [w, h];
  a.load = done => loader.load(`art/${a.id}.jpg`, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    artMat.map = t; artMat.color.set('#ffffff'); artMat.needsUpdate = true; loaded++; progress(); done();
  }, undefined, () => { loaded++; progress(); done(); });
  queue.push(a);
});
pump();

/* ---------- the visitor: a place on the stair, and where they look ---------- */
const me = { phi: PH0 + .25, rad: RV, look: 0, pitch: 0.16, dy: 0 };
const baseYaw = p => Math.PI - p - 0.95;  // up the stair, turned toward the open middle so every level shows
const pose = () => ({ x: me.rad * Math.cos(me.phi), z: me.rad * Math.sin(me.phi), y: floorY(me.phi) + EYE + me.dy, yaw: baseYaw(me.phi) + me.look });
const held = new Set();
const keys = { ArrowUp: 'fwd', KeyW: 'fwd', ArrowDown: 'back', KeyS: 'back', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyQ: 'sl', KeyE: 'sr' };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { escape(); return; }
  if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
  if (e.code === 'Space' && !e.target.closest?.('button,a') && !anyPanel() && $('#intro').hidden) { e.preventDefault(); if (zoomOn) unzoom(); else zoom(focusOn || target()); return; }
  if (zoomOn && (e.code === 'ArrowRight' || e.code === 'KeyD')) { zoom(items[(zoomOn.i + 1) % items.length]); e.preventDefault(); return; }
  if (zoomOn && (e.code === 'ArrowLeft' || e.code === 'KeyA')) { zoom(items[(zoomOn.i - 1 + items.length) % items.length]); e.preventDefault(); return; }
  if (focusOn && (e.code === 'ArrowRight' || e.code === 'KeyD')) { step(1); e.preventDefault(); return; }
  if (focusOn && (e.code === 'ArrowLeft' || e.code === 'KeyA')) { step(-1); e.preventDefault(); return; }
  if (e.key === '/' ) { openSearch(); e.preventDefault(); return; }
  const k = keys[e.code]; if (k && !anyPanel()) { held.add(k); if (focusOn || zoomOn) leaveFocus(); e.preventDefault(); }
});
addEventListener('keyup', e => { const k = keys[e.code]; if (k) held.delete(k); });
addEventListener('blur', () => held.clear());
document.querySelectorAll('[data-move]').forEach(b => {
  const k = b.dataset.move;
  const on = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held.add(k); b.classList.add('on'); if (focusOn || zoomOn) leaveFocus(); };
  const off = () => { held.delete(k); b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { held.add(k); if (focusOn || zoomOn) leaveFocus(); e.preventDefault(); e.stopPropagation(); } });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') held.delete(k); });
  b.addEventListener('blur', off);
});
canvas.addEventListener('wheel', e => { if (anyPanel()) return; e.preventDefault(); if (focusOn || zoomOn) leaveFocus(); me.phi = Math.min(PH1, Math.max(PH0, me.phi + e.deltaY * 0.0016)); }, { passive: false });

/* look by dragging, pick by tapping */
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag) { hover(e); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved > 6) {
    if (focusOn || zoomOn) leaveFocus();
    me.look += dx * 0.0042; me.pitch = Math.max(-0.55, Math.min(0.5, me.pitch + dy * 0.0035));
  }
});
canvas.addEventListener('pointerup', e => { if (drag && drag.moved <= 6) pick(e); drag = null; });
canvas.addEventListener('pointercancel', () => drag = null);
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hit = e => {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(clickables, false)[0];
  return h && h.distance < 14 ? h.object.userData.item : null;
};
const hover = e => { canvas.style.cursor = hit(e) ? 'pointer' : 'grab'; };
const pick = e => { const a = hit(e); if (a) focus(a); };

/* ---------- moving the camera along the stair ---------- */
let focusOn = null, glide = null, jumps = 0, zoomOn = null;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const angle = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d; };
const KEYS = ['phi', 'rad', 'look', 'pitch', 'dy'];
function goTo(to, after) {
  to.look = angle(me.look, to.look);
  if (reduced) { Object.assign(me, to); after?.(); return; }
  jumps++;
  // a long climb takes longer, so the ride round the tower stays readable
  const dur = Math.min(3.2, Math.max(1.05, 0.8 + Math.abs(to.phi - me.phi) * 0.22));
  glide = { from: { ...me }, to, t: 0, dur, after };
}
// the stance in front of painting a at distance dist, shifted sideways by side
function stance(a, dist, side, pitch) {
  const rad = Math.max(RI + .4, RW - .07 - dist), phi = a.th + side / rad;
  const look = phi - a.th - 1.5 * Math.PI + .95;   // face straight out to the wall
  return { phi, rad, look, pitch, dy: a.y - (floorY(phi) + EYE) };
}
function focus(a) {
  const wide = innerWidth > 900, dist = wide ? Math.max(2.3, Math.max(a.size[1], a.size[0] * .8) * 1.8) : Math.max(2.6, a.size[1] * 2.4, a.size[0] * 1.9);
  const side = wide ? Math.min(0.7, dist * .26) : 0;   // keep the painting clear of the info card
  want(a); focusOn = a; endZoom();
  goTo(stance(a, dist, side, wide ? -0.02 : -0.24));
  showInfo(a);
  history.replaceState(null, '', location.pathname + location.search + '#' + a.id);
}
function endZoom() { zoomOn = null; document.body.classList.remove('zoom'); $('#cap').inert = true; }
function leaveFocus() { focusOn = null; glide = null; jumps++; endZoom(); $('#info').hidden = true; history.replaceState(null, '', location.pathname + location.search); }

/* ---------- zoom: the painting fills about 80% of the screen ---------- */
function target() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const h = ray.intersectObjects(clickables, false)[0];
  if (h && h.distance < 18) return h.object.userData.item;
  const p = pose(), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  let best = null, score = -1;
  items.forEach(a => {
    const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz);
    if (d > 9 || Math.abs(a.y - p.y) > 2.2) return;
    const ahead = (dx * fx + dz * fz) / d, faces = -(a.nx * fx + a.nz * fz);
    if (ahead > 0.6 && faces > 0.1) { const sc = ahead - d * 0.05; if (sc > score) { score = sc; best = a; } }
  });
  return best;
}
function zoom(a) {
  if (!a) { const t = $('#toast'); t.textContent = 'Turn toward a painting, then press Space.'; t.classList.add('on'); clearTimeout(zoom.t); zoom.t = setTimeout(() => t.classList.remove('on'), 1800); return; }
  const [w, h] = a.size, F = 2 * (0.09 + 0.045);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max((h + F) / 2 / (tan * 0.8), (w + F) / 2 / (tan * camera.aspect * 0.8)) + 0.05;
  want(a); zoomOn = a; focusOn = a;
  goTo(stance(a, dist, 0, 0));
  $('#info').hidden = true; document.body.classList.add('zoom'); $('#cap').inert = false;
  $('#cap-title').textContent = a.title; $('#cap-artist').textContent = `${a.artist} · ${detail(a)}`;
  history.replaceState(null, '', location.pathname + location.search + '#' + a.id);
}
function unzoom() { const a = zoomOn; endZoom(); if (a) focus(a); }
$('#zoom-btn').addEventListener('click', () => zoomOn ? unzoom() : zoom(focusOn || target()));
$('#info-zoom').addEventListener('click', () => zoom(focusOn));
$('#cap-prev').addEventListener('click', () => zoomOn && zoom(items[(zoomOn.i - 1 + items.length) % items.length]));
$('#cap-next').addEventListener('click', () => zoomOn && zoom(items[(zoomOn.i + 1) % items.length]));
$('#cap-back').addEventListener('click', unzoom);
// the painting just ahead on the stair
const ahead = () => { const k = items.findIndex(a => a.th >= me.phi - .25); return k < 0 ? items.length - 1 : k; };
function step(d) { const i = focusOn ? focusOn.i + d : ahead(); focus(items[(i + items.length) % items.length]); }

/* ---------- panels ---------- */
function showInfo(a) {
  const info = $('#info'); info.hidden = false;
  $('#info-img').src = `art/${a.id}.jpg`;
  $('#info-title').textContent = a.title;
  $('#info-artist').textContent = a.artist;
  $('#info-meta').innerHTML = [
    ['Age', show(a.age) ?? '<i>to come</i>'], ['From', show(a.place) ?? '<i>to come</i>'], ['Year', show(a.year) ?? '<i>to come</i>'],
    ['Category', show(a.category) ?? '<i>to come</i>'], ['Hangs in', `${roomName(a.room)}, no. ${a.n}`]
  ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  $('#info-count').textContent = `${a.i + 1} of ${items.length}`;
}
$('#info-prev').addEventListener('click', () => step(-1));
$('#info-next').addEventListener('click', () => step(1));
$('#info-close').addEventListener('click', leaveFocus);
$('#tour').addEventListener('click', () => step(1));

const anyPanel = () => !$('#search').hidden || !$('#list').hidden;
function closeSearch() { if ($('#search').hidden) return; $('#search').hidden = true; back(); }
function escape() {
  if (zoomOn) unzoom();
  else if (!$('#search').hidden) closeSearch();
  else if (!$('#list').hidden) closeList();
  else if (focusOn) leaveFocus();
}
function openSearch() { opener = document.activeElement; closeList(true); $('#search').hidden = false; $('#q').focus(); $('#q').select(); renderResults(); }
const hay = a => [a.artist, a.title, a.place, a.year, a.category, `no ${a.n}`, `no. ${a.n}`, roomName(a.room)].filter(Boolean).join(' ').toLowerCase();
function renderResults() {
  const q = $('#q').value.trim().toLowerCase();
  const res = items.filter(a => !q || hay(a).includes(q));
  $('#count').textContent = q ? `${res.length} ${res.length === 1 ? 'match' : 'matches'}` : `All ${items.length} artworks`;
  $('#results').innerHTML = res.map(a => `<li><button type="button" data-i="${a.i}"><img src="thumb/${a.id}.jpg" alt="" loading="lazy"><span><b>${a.artist}</b>${a.title}<small>${roomName(a.room)} · no. ${a.n}</small></span></button></li>`).join('')
    || `<li class="none">No artwork matches “${q.replace(/[<>&]/g, '')}”. Try an artist's name, a title or a level.</li>`;
}
$('#q').addEventListener('input', renderResults);
$('#results').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; closeSearch(); focus(items[+b.dataset.i]); });
$('#open-search').addEventListener('click', openSearch);
$('#search-close').addEventListener('click', closeSearch);
buildList();
$('#open-list').addEventListener('click', openList);
$('#list').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; closeList(); focus(items[+b.dataset.i]); });


/* ---------- map: the five levels, twelve paintings each, level 1 at the bottom ---------- */
const map = $('#map'), mg = map.getContext('2d');
const sizeMap = () => { const r = map.getBoundingClientRect(); map.width = r.width * devicePixelRatio; map.height = r.height * devicePixelRatio; };
const cell = () => { const W = map.width, H = map.height, gx = W / PER, gy = H / TURNS; return { W, H, gx, gy }; };
const drawMap = () => {
  const { W, H, gx, gy } = cell();
  mg.clearRect(0, 0, W, H);
  items.forEach(a => {
    const col = a.i % PER, row = TURNS - 1 - a.room;
    mg.fillStyle = a === focusOn ? '#0f7d45' : (a.room === Math.floor(Math.max(0, me.phi - TH0 + .5) / TAU) ? '#9d958f' : '#cfc8c3');
    mg.fillRect(col * gx + gx * .18, row * gy + gy * .22, gx * .64, gy * .56);
  });
  const u = Math.max(0, (me.phi - TH0) / (TAU / PER)), row = Math.min(TURNS - 1, Math.floor(u / PER)), col = u - row * PER;
  mg.fillStyle = '#0f7d45'; mg.beginPath(); mg.arc(Math.min(W - 4, (col + .5) * gx), (TURNS - 1 - row + .5) * gy, Math.max(3.5 * devicePixelRatio, gy * .22), 0, 7); mg.fill();
};
map.addEventListener('click', e => {
  const r = map.getBoundingClientRect(), { gx, gy } = cell();
  const col = Math.floor((e.clientX - r.left) * devicePixelRatio / gx), row = TURNS - 1 - Math.floor((e.clientY - r.top) * devicePixelRatio / gy);
  const a = items[row * PER + col]; if (a) focus(a);
});

/* ---------- loop ---------- */
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 76 : 68; camera.updateProjectionMatrix(); sizeMap(); };
let refit; addEventListener('resize', () => { resize(); clearTimeout(refit); refit = setTimeout(() => { if (zoomOn) zoom(zoomOn); else if (focusOn) focus(focusOn); }, 250); }); resize();
let last = performance.now(), lastRoom = null;
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (glide) {
    glide.t += dt / glide.dur; const k = ease(Math.min(1, glide.t));
    for (const p of KEYS) me[p] = glide.from[p] + (glide.to[p] - glide.from[p]) * k;
    if (glide.t >= 1) { const a = glide.after; glide = null; a?.(); }
  } else {
    const tr = 1.6 * dt;
    if (held.has('left')) me.look += tr;
    if (held.has('right')) me.look -= tr;
    let m = 0;
    if (held.has('fwd')) m += 1;
    if (held.has('back')) m -= 1;
    if (m) {
      me.phi = Math.min(PH1, Math.max(PH0, me.phi + m * 2.5 * dt / me.rad));
      me.rad += (RV - me.rad) * .05; me.look *= .95; me.dy *= .9; me.pitch += (0.16 - me.pitch) * .05;
    }
  }
  const p = pose();
  camera.position.set(p.x, p.y + (held.has('fwd') || held.has('back') ? Math.sin(now / 170) * 0.012 : 0), p.z);
  camera.rotation.set(me.pitch, p.yaw, 0);
  if (!reduced) banner.rotation.y = now / 9000;
  const lv = Math.min(TURNS - 1, Math.floor(Math.max(0, me.phi - TH0 + .5) / TAU));
  if (lv !== lastRoom) { lastRoom = lv; $('#where').textContent = $('#where2').textContent = `${roomName(lv)} of ${TURNS}`; }
  drawMap();
  renderer.render(scene, camera);
});

/* ---------- start ---------- */
$('#intro-go').addEventListener('click', () => {
  $('#intro').hidden = true; document.body.classList.add('live');
  const id = location.hash.slice(1); const a = items.find(x => x.id === id);
  if (a) focus(a);
});
addEventListener('hashchange', () => { if (!$('#intro').hidden) return; const a = items.find(x => x.id === location.hash.slice(1)); if (a && a !== focusOn) focus(a); });
}

/* ---------- the list view (also the no-3D fallback) ---------- */
function buildList() {
  $('#list-grid').innerHTML = items.map(a => `<li><button type="button" data-i="${a.i}"><img src="thumb/${a.id}.jpg" alt="${a.title} by ${a.artist}" loading="lazy"><b>${a.title}</b><span>${a.artist}</span><small>${detail(a)}</small></button></li>`).join('');
  const noGl = document.documentElement.classList.contains('no-gl');
  if (noGl) $('#list').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) window.open(`art/${items[+b.dataset.i].id}.jpg`, '_self'); });
}
var opener = null;
function back() { const o = opener; opener = null; if (o && document.contains(o)) o.focus(); }
const hudInert = v => ['.top', '.mapbox', '.pad', '#info'].forEach(q => { const el = $(q); if (el) el.inert = v; });
function openList() { if ($('#list').hidden) opener = document.activeElement; $('#search').hidden = true; $('#list').hidden = false; hudInert(true); $('#mode-3d').setAttribute('aria-pressed', 'false'); $('#open-list').setAttribute('aria-pressed', 'true'); $('#list-close').focus(); }
function closeList(quiet) { const was = !$('#list').hidden; $('#list').hidden = true; hudInert(false); if (was && !quiet) back(); $('#mode-3d').setAttribute('aria-pressed', 'true'); $('#open-list').setAttribute('aria-pressed', 'false'); }
$('#list-close').addEventListener('click', () => closeList());
$('#mode-3d').addEventListener('click', () => closeList());
