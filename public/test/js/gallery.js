import * as THREE from 'three';
import { ARTWORKS } from './artworks.js';

/* ---------- layout (metres). x runs left to right through the building ---------- */
const LOBBY = 12, ROOM = 18, ROOMS = 5, D = 12, HZ = D / 2, WALL_H = 4.6, EYE = 1.62;
const LEN = LOBBY + ROOMS * ROOM;
const DOOR_W = 3.2, DOOR_H = 3.4, T = 0.3;   // doorway width/height, wall thickness
const roomX0 = i => LOBBY + i * ROOM;
const roomOf = x => x < LOBBY ? -1 : Math.min(ROOMS - 1, Math.floor((x - LOBBY) / ROOM));
const roomName = i => i < 0 ? 'Lobby' : `Room ${i + 1}`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const show = v => v == null || v === '' ? null : v;
const detail = a => { const p = [show(a.age) && `Age ${a.age}`, show(a.place), show(a.year)].filter(Boolean); return p.length ? p.join(' · ') : 'Age, place and year to come'; };

/* ---------- where each artwork hangs ---------- */
// per room: 5 on the north wall, 5 on the south wall, 1 on each face of the centre partition
const spots = [];
for (let r = 0; r < ROOMS; r++) {
  const x0 = roomX0(r), cx = x0 + ROOM / 2;
  for (let k = 0; k < 5; k++) spots.push({ x: x0 + 2.6 + k * 3.2, z: -HZ + T / 2 + 0.03, nx: 0, nz: 1, room: r });
  spots.push({ x: cx - T / 2 - 0.03, z: 0, nx: -1, nz: 0, room: r, big: true });
  spots.push({ x: cx + T / 2 + 0.03, z: 0, nx: 1, nz: 0, room: r, big: true });
  for (let k = 0; k < 5; k++) spots.push({ x: x0 + 15.4 - k * 3.2, z: HZ - T / 2 - 0.03, nx: 0, nz: -1, room: r });
}
const items = ARTWORKS.slice(0, spots.length).map((a, i) => ({ ...a, ...spots[i], i }));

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
scene.background = new THREE.Color('#dedad6');
scene.fog = new THREE.Fog('#dedad6', 30, 80);
const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 200);
camera.rotation.order = 'YXZ';

scene.add(new THREE.HemisphereLight('#ffffff', '#7c7772', 1.5));
const sun = new THREE.DirectionalLight('#fff6ea', 1.7); sun.position.set(LEN / 2 - 30, 30, 22); sun.target.position.set(LEN / 2, 0, 0); scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#eef3ff', 0.5); fill.position.set(LEN / 2 + 30, 20, -20); fill.target.position.set(LEN / 2, 0, 0); scene.add(fill, fill.target);

/* textures drawn in code */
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
}, [LEN / 3, D / 3]);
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

/* walls: kept as boxes for drawing and as rectangles for collision */
const solids = [];
const box = (x0, x1, z0, z1, y0, y1, mat) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); scene.add(m);
  if (y0 < 2) solids.push({ x0, x1, z0, z1 });
  return m;
};
const floor = new THREE.Mesh(new THREE.PlaneGeometry(LEN, D), floorMat);
floor.rotation.x = -Math.PI / 2; floor.position.set(LEN / 2, 0, 0); scene.add(floor);
const ceil = new THREE.Mesh(new THREE.PlaneGeometry(LEN, D), ceilMat);
ceil.rotation.x = Math.PI / 2; ceil.position.set(LEN / 2, WALL_H, 0); scene.add(ceil);
box(-T, LEN + T, -HZ - T, -HZ, 0, WALL_H, wallMat);          // north
box(-T, LEN + T, HZ, HZ + T, 0, WALL_H, wallMat);            // south
box(-T, 0, -HZ, HZ, 0, WALL_H, wallMat);                     // west
box(LEN, LEN + T, -HZ, HZ, 0, WALL_H, wallMat);              // east
for (let r = 0; r < ROOMS; r++) {                            // dividers with doorways
  const x = roomX0(r);
  box(x - T / 2, x + T / 2, -HZ, -DOOR_W / 2, 0, WALL_H, wallMat);
  box(x - T / 2, x + T / 2, DOOR_W / 2, HZ, 0, WALL_H, wallMat);
  box(x - T / 2, x + T / 2, -DOOR_W / 2, DOOR_W / 2, DOOR_H, WALL_H, wallMat);
  const cx = x + ROOM / 2;                                     // centre partition
  box(cx - T / 2, cx + T / 2, -3.2, 3.2, 0, 3.6, partMat);
  // skylight strips
  for (const dz of [-3, 3]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(ROOM - 4, 0.7), lightMat); l.rotation.x = Math.PI / 2; l.position.set(cx, WALL_H - 0.01, dz); scene.add(l); }
}
{ const l = new THREE.Mesh(new THREE.PlaneGeometry(LOBBY - 3, 0.7), lightMat); l.rotation.x = Math.PI / 2; l.position.set(LOBBY / 2, WALL_H - 0.01, 0); scene.add(l); }
// soft shade where walls meet the floor
const seam = (x, z, w, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.5), fadeMat); m.position.set(x, 0.25, z); m.rotation.y = ry; scene.add(m); };
seam(LEN / 2, -HZ + 0.01, LEN, 0); seam(LEN / 2, HZ - 0.01, LEN, Math.PI);

/* signs drawn on walls */
const textPlane = (w, h, px, draw) => {
  const t = canvasTex(Math.round(w * px), Math.round(h * px), draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
};
const FONT = '"Figtree", system-ui, sans-serif';
{ // lobby: the welcome wall
  const m = textPlane(8, 3, 160, (g, w, h) => {
    g.fillStyle = '#2b2622'; g.font = `600 ${h * .3}px ${FONT}`; g.fillText('CreArt Canada', 0, h * .32);
    g.font = `400 ${h * .1}px ${FONT}`; g.fillText('A gallery of past entries, ages 5 to 18', 4, h * .52);
    g.fillStyle = '#0f7d45'; g.font = `600 ${h * .085}px ${FONT}`; g.fillText('60 artworks in five rooms. Walk to the right to begin.', 4, h * .72);
  });
  m.position.set(5.8, 2.4, -HZ + 0.02); scene.add(m);
  const e = textPlane(6, 2.2, 160, (g, w, h) => {
    g.fillStyle = '#2b2622'; g.font = `600 ${h * .34}px ${FONT}`; g.fillText('Embrace', 0, h * .42);
    g.font = `400 ${h * .11}px ${FONT}`; g.fillText('The 2027 theme. Entries Jan 1 – Jun 15, 2027.', 4, h * .66);
  });
  e.position.set(6, 2.3, HZ - 0.02); e.rotation.y = Math.PI; scene.add(e);
}
for (let r = 0; r < ROOMS; r++) { // room numbers over each doorway, both sides
  for (const side of [-1, 1]) {
    const label = side < 0 ? roomName(r) : roomName(r - 1);
    const m = textPlane(2.4, 0.5, 200, (g, w, h) => { g.fillStyle = '#2b2622'; g.font = `600 ${h * .55}px ${FONT}`; g.textAlign = 'center'; g.fillText(label, w / 2, h * .7); });
    m.position.set(roomX0(r) + side * (T / 2 + 0.02), DOOR_H + 0.5, 0);
    m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(m);
  }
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
const ready = () => { const b = $('#intro-go'); if (!b.disabled) return; b.disabled = false; b.textContent = 'Start walking'; if (!$('#intro').hidden) b.focus(); };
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
  grp.position.set(a.x, 1.65, a.z);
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

/* ---------- the visitor ---------- */
const me = { x: 1.6, z: 0.9, yaw: -Math.PI / 2 + 0.1, pitch: 0.02, y: EYE };
const R = 0.38;
const collide = () => {
  me.x = Math.min(LEN - R, Math.max(R, me.x)); me.z = Math.min(HZ - R, Math.max(-HZ + R, me.z));
  for (const s of solids) {
    const nx = Math.max(s.x0, Math.min(me.x, s.x1)), nz = Math.max(s.z0, Math.min(me.z, s.z1));
    const dx = me.x - nx, dz = me.z - nz, d2 = dx * dx + dz * dz;
    if (d2 < R * R) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2); me.x = nx + dx / d * R; me.z = nz + dz / d * R; }
      else { // centre inside: push out the short way
        const o = [[s.x0 - R - me.x, 0], [s.x1 + R - me.x, 0], [0, s.z0 - R - me.z], [0, s.z1 + R - me.z]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
        me.x += o[0]; me.z += o[1];
      }
    }
  }
};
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

/* look by dragging, pick by tapping */
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag) { hover(e); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved > 6) {
    if (focusOn || zoomOn) leaveFocus();
    me.yaw += dx * 0.0042; me.pitch = Math.max(-0.55, Math.min(0.5, me.pitch + dy * 0.0035));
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

/* ---------- moving the camera to an artwork ---------- */
let focusOn = null, glide = null, jumps = 0, zoomOn = null;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const angle = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
function goTo(x, z, yaw, pitch = 0, after, y = EYE) {
  const rx = roomOf(x), cx = roomX0(rx) + ROOM / 2;
  const sameRoom = rx === roomOf(me.x) && (rx < 0 || Math.sign(x - cx) === Math.sign(me.x - cx));
  const to = { x, z, yaw: angle(me.yaw, yaw), pitch, y };
  if (reduced) { Object.assign(me, to); after?.(); return; }
  if (sameRoom) { jumps++; $('#veil').classList.remove('on'); glide = { from: { ...me }, to, t: 0, dur: 1.1, after }; return; }
  // across rooms: a short fade, then appear at the spot
  glide = null;
  const veil = $('#veil'); veil.classList.add('on');
  const ticket = ++jumps;
  setTimeout(() => { if (ticket !== jumps) return; glide = null; Object.assign(me, to); veil.classList.remove('on'); after?.(); }, 260);
}
function focus(a) {
  const wide = innerWidth > 900, dist = wide ? Math.max(2.5, Math.max(a.size[1], a.size[0] * .8) * 1.85) : Math.max(2.8, a.size[1] * 2.5, a.size[0] * 1.9);
  const side = wide ? Math.min(0.75, dist * .26) : 0;   // keep the painting clear of the info card
  const x = a.x + a.nx * dist + a.nz * side, z = a.z + a.nz * dist - a.nx * side;
  const yaw = Math.atan2(a.nx, a.nz);   // camera looks along -normal
  want(a); focusOn = a; endZoom();
  goTo(x, z, yaw, wide ? -0.02 : -0.24);
  showInfo(a);
  history.replaceState(null, '', location.pathname + location.search + '#' + a.id);
}
function endZoom() { zoomOn = null; document.body.classList.remove('zoom'); $('#cap').inert = true; }
function leaveFocus() { focusOn = null; glide = null; jumps++; $('#veil').classList.remove('on'); endZoom(); $('#info').hidden = true; history.replaceState(null, '', location.pathname + location.search); }

/* ---------- zoom: the painting fills about 80% of the screen ---------- */
// the painting straight ahead, else the best one roughly in front and facing you
function target() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const h = ray.intersectObjects(clickables, false)[0];
  if (h && h.distance < 16) return h.object.userData.item;
  const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  let best = null, score = -1;
  items.forEach(a => {
    const dx = a.x - me.x, dz = a.z - me.z, d = Math.hypot(dx, dz);
    if (d > 13 || d < 0.01) return;
    const ahead = (dx * fx + dz * fz) / d, faces = -(a.nx * fx + a.nz * fz);
    if (ahead > 0.7 && faces > 0.2) { const sc = ahead - d * 0.04; if (sc > score) { score = sc; best = a; } }
  });
  return best;
}
function zoom(a) {
  if (!a) { const t = $('#toast'); t.textContent = 'Turn toward a painting, then press Space.'; t.classList.add('on'); clearTimeout(zoom.t); zoom.t = setTimeout(() => t.classList.remove('on'), 1800); return; }
  const [w, h] = a.size, F = 2 * (0.09 + 0.045);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max((h + F) / 2 / (tan * 0.8), (w + F) / 2 / (tan * camera.aspect * 0.8)) + 0.05;
  want(a); zoomOn = a; focusOn = a;
  goTo(a.x + a.nx * dist, a.z + a.nz * dist, Math.atan2(a.nx, a.nz), 0, null, 1.65);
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
function step(d) { const i = focusOn ? focusOn.i : (me.x < LOBBY ? (d > 0 ? -1 : 0) : nearest()); focus(items[(i + d + items.length) % items.length]); }
const nearest = () => { let b = 0, bd = 1e9; items.forEach((a, i) => { const d = Math.hypot(a.x - me.x, a.z - me.z); if (d < bd) { bd = d; b = i; } }); return b; };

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
$('#tour').addEventListener('click', () => step(focusOn || me.x < LOBBY ? 1 : 0));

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
    || `<li class="none">No artwork matches “${q.replace(/[<>&]/g, '')}”. Try an artist's name, a title or a room number.</li>`;
}
$('#q').addEventListener('input', renderResults);
$('#results').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; closeSearch(); focus(items[+b.dataset.i]); });
$('#open-search').addEventListener('click', openSearch);
$('#search-close').addEventListener('click', closeSearch);
buildList();
$('#open-list').addEventListener('click', openList);
$('#list').addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (!b) return; closeList(); focus(items[+b.dataset.i]); });

/* ---------- minimap: the building as one long strip ---------- */
const map = $('#map'), mg = map.getContext('2d');
const sizeMap = () => { const r = map.getBoundingClientRect(); map.width = r.width * devicePixelRatio; map.height = r.height * devicePixelRatio; };
const drawMap = () => {
  const W = map.width, H = map.height, s = Math.min((W - 8) / LEN, (H - 8) / D), ox = (W - LEN * s) / 2, oy = (H - D * s) / 2;
  const X = x => ox + x * s, Z = z => oy + (z + HZ) * s;
  mg.clearRect(0, 0, W, H);
  mg.fillStyle = 'rgba(255,255,255,.9)'; mg.fillRect(X(0), Z(-HZ), LEN * s, D * s);
  mg.strokeStyle = '#2b2622'; mg.lineWidth = Math.max(1, s * .25); mg.strokeRect(X(0), Z(-HZ), LEN * s, D * s);
  for (let r = 0; r < ROOMS; r++) {
    const x = X(roomX0(r)); mg.beginPath(); mg.moveTo(x, Z(-HZ)); mg.lineTo(x, Z(-DOOR_W / 2)); mg.moveTo(x, Z(DOOR_W / 2)); mg.lineTo(x, Z(HZ)); mg.stroke();
    mg.fillStyle = '#2b2622'; mg.fillRect(X(roomX0(r) + ROOM / 2) - s * .2, Z(-3.2), s * .4, 6.4 * s);
  }
  items.forEach(a => { mg.fillStyle = a === focusOn ? '#0f7d45' : '#b8b2ad'; const v = a.nx !== 0; mg.fillRect(X(a.x) - s * (v ? .25 : .6), Z(a.z) - s * (v ? .6 : .25), s * (v ? .5 : 1.2), s * (v ? 1.2 : .5)); });
  const px = X(me.x), pz = Z(me.z), fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
  mg.fillStyle = 'rgba(15,125,69,.18)'; mg.beginPath(); mg.moveTo(px, pz);
  mg.arc(px, pz, s * 5, Math.atan2(fz, fx) - .55, Math.atan2(fz, fx) + .55); mg.closePath(); mg.fill();
  mg.fillStyle = '#0f7d45'; mg.beginPath(); mg.arc(px, pz, Math.max(3.5 * devicePixelRatio, s * .55), 0, 7); mg.fill();
  return { X, Z, s, ox, oy };
};
map.addEventListener('click', e => {
  const r = map.getBoundingClientRect(), W = map.width, H = map.height;
  const s = Math.min((W - 8) / LEN, (H - 8) / D), ox = (W - LEN * s) / 2, oy = (H - D * s) / 2;
  const x = ((e.clientX - r.left) * devicePixelRatio - ox) / s, z = ((e.clientY - r.top) * devicePixelRatio - oy) / s - HZ;
  if (x < 0 || x > LEN) return;
  if (focusOn) leaveFocus();
  const tx = Math.min(LEN - 1, Math.max(1, x)), tz = Math.max(-HZ + 1.5, Math.min(HZ - 1.5, z));
  const nearWall = Math.abs(tx - (roomX0(roomOf(tx)) + ROOM / 2)) < T / 2 + R + .1 && roomOf(tx) >= 0;
  const out = 3.2 + R + .2, fz = nearWall && Math.abs(tz) < out ? (tz < 0 ? -out : out) : tz;
  goTo(tx, fz, me.yaw);
});

/* ---------- loop ---------- */
const resize = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 72 : 62; camera.updateProjectionMatrix(); sizeMap(); };
let refit; addEventListener('resize', () => { resize(); clearTimeout(refit); refit = setTimeout(() => { if (zoomOn) zoom(zoomOn); else if (focusOn) focus(focusOn); }, 250); }); resize();
let last = performance.now(), lastRoom = null;
renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (glide) {
    glide.t += dt / glide.dur; const k = ease(Math.min(1, glide.t));
    for (const p of ['x', 'z', 'yaw', 'pitch', 'y']) me[p] = glide.from[p] + (glide.to[p] - glide.from[p]) * k;
    if (glide.t >= 1) { const a = glide.after; glide = null; a?.(); }
  } else {
    const sp = 3.3 * dt, tr = 1.7 * dt;
    if (held.has('left')) me.yaw += tr;
    if (held.has('right')) me.yaw -= tr;
    const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw);
    let mx = 0, mz = 0;
    if (held.has('fwd')) { mx += fx; mz += fz; }
    if (held.has('back')) { mx -= fx; mz -= fz; }
    if (held.has('sl')) { mx += fz; mz -= fx; }
    if (held.has('sr')) { mx -= fz; mz += fx; }
    if (mx || mz) { me.x += mx * sp; me.z += mz * sp; me.pitch *= 0.92; collide(); }
    if (!zoomOn) me.y += (EYE - me.y) * 0.12;
  }
  camera.position.set(me.x, me.y + (held.has('fwd') || held.has('back') ? Math.sin(now / 160) * 0.012 : 0), me.z);
  camera.rotation.set(me.pitch, me.yaw, 0);
  const rm = roomOf(me.x);
  if (rm !== lastRoom) { lastRoom = rm; $('#where').textContent = $('#where2').textContent = rm < 0 ? 'Lobby' : `${roomName(rm)} of ${ROOMS}`; }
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
