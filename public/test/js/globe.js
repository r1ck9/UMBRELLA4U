// A small world of paintings. Past entries tile the globe; arcs carry art from the countries
// CreArt names to Richmond, BC, where the competition is run. Drag to spin, select a painting.
import * as THREE from 'three';

const deg = THREE.MathUtils.degToRad;
const onSphere = (lat, lon, r) => new THREE.Vector3(Math.cos(deg(lat)) * Math.cos(deg(lon)), Math.sin(deg(lat)), -Math.cos(deg(lat)) * Math.sin(deg(lon))).multiplyScalar(r);

export function mountGlobe(canvas, list, { places = [], home, onPick } = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9c0ba', 1.5));
  const key = new THREE.DirectionalLight('#fff6ec', 1.6); key.position.set(-5, 6, 8); scene.add(key);

  const R = 4, spin = new THREE.Group(); scene.add(spin);
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(R - .06, 64, 48), new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: .9 })));
  // faint lines of latitude and longitude, so it reads as a globe
  const grid = new THREE.LineBasicMaterial({ color: '#6d625a', transparent: true, opacity: .55 });
  for (let la = -60; la <= 60; la += 30) { const pts = []; for (let lo = 0; lo <= 360; lo += 6) pts.push(onSphere(la, lo, R - .04)); spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), grid)); }
  for (let lo = 0; lo < 360; lo += 30) { const pts = []; for (let la = -90; la <= 90; la += 6) pts.push(onSphere(la, lo, R - .04)); spin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), grid)); }

  // paintings spread evenly (a Fibonacci spiral), facing out
  const loader = new THREE.TextureLoader(), tiles = [], frameMat = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: .7 });
  const n = list.length, golden = Math.PI * (3 - Math.sqrt(5));
  list.forEach((a, i) => {
    const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), th = i * golden;
    const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
    const k = a.w / a.h, s = 1.02, w = k >= 1 ? s : s * k, h = k >= 1 ? s / k : s;
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(new THREE.BoxGeometry(w + .09, h + .09, .05), frameMat));
    const mat = new THREE.MeshBasicMaterial({ color: '#cfc8c2', toneMapped: false });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); art.position.z = .03; grp.add(art);
    grp.position.copy(dir).multiplyScalar(R); grp.lookAt(dir.clone().multiplyScalar(R * 2));
    art.userData.i = i; spin.add(grp); tiles.push({ a, grp, dir, lift: 0, art });
    loader.load(`thumb/${a.id}.jpg`, t => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.color.set('#fff'); mat.needsUpdate = true; });
  });

  // places: a green pin and name for each, and an arc that carries art home
  const label = (text, strong) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = `600 44px Figtree, system-ui, sans-serif`;
    g.font = f; const w = Math.ceil(g.measureText(text).width) + 44; c.width = w; c.height = 72;
    g.font = f; g.fillStyle = strong ? '#0f7d45' : '#fbfaf7'; g.beginPath(); g.roundRect(0, 0, w, 72, 36); g.fill();
    g.fillStyle = strong ? '#ffffff' : '#2b2622'; g.textBaseline = 'middle'; g.fillText(text, 22, 38);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sp.scale.set(w / 72 * .62, .62, 1); sp.renderOrder = 10; return sp;
  };
  const pinMat = new THREE.MeshBasicMaterial({ color: '#0f7d45' }), arcs = [], labels = [];
  const homeV = home && onSphere(home.lat, home.lon, R);
  [...places, ...(home ? [{ ...home, home: true }] : [])].forEach(p => {
    const v = onSphere(p.lat, p.lon, R), out = v.clone().normalize();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .34, 6), pinMat);
    stick.position.copy(out.clone().multiplyScalar(R + .17)); stick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out); spin.add(stick);
    const head = new THREE.Mesh(new THREE.SphereGeometry(p.home ? .16 : .11, 16, 12), pinMat); head.position.copy(out.clone().multiplyScalar(R + .36)); spin.add(head);
    const lb = label(p.name, p.home); lb.position.copy(out.clone().multiplyScalar(R + .78)); spin.add(lb); labels.push({ lb, out });
    if (!p.home && homeV) {
      // a great-circle arc lifted off the surface
      const pts = []; for (let t = 0; t <= 1.0001; t += 1 / 64) { const q = v.clone().lerp(homeV, t).normalize(); pts.push(q.multiplyScalar(R + .3 + Math.sin(t * Math.PI) * 1.1)); }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, .045, 6), new THREE.MeshBasicMaterial({ color: '#0f7d45', transparent: true, opacity: .85 }));
      tube.geometry.setDrawRange(0, 0); spin.add(tube);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 10), new THREE.MeshBasicMaterial({ color: '#7fd3a6' })); spin.add(dot);
      arcs.push({ tube, dot, curve, count: tube.geometry.index.count, phase: arcs.length * .33 });
    }
  });

  // spin by dragging, with a little throw
  let vy = reduced ? 0 : .14, tilt = .62, drag = null, hover = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(tiles.map(t => t.art))[0]; return h ? tiles[h.object.userData.i] : null; };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { hover = pick(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    spin.rotation.y += dx * .006; tilt = Math.max(-.6, Math.min(1.1, tilt + dy * .004)); vy = dx * .36;
  });
  canvas.addEventListener('pointerup', e => { if (drag && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7) { const t = pick(e); if (t) onPick?.(t.a); } drag = null; });
  canvas.addEventListener('pointerleave', () => hover = null);

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const dist = 22; camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    const vh = 2 * Math.tan(deg(camera.fov / 2)) * dist, vw = vh * camera.aspect;
    spin.scale.setScalar(Math.min(vh * .47 / (R + 1.2), vw * .47 / (R + 1.2)));
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(layout).observe(canvas); layout();
  // start with Richmond facing the viewer, turned a little so China's arc shows
  if (homeV) spin.rotation.y = -Math.atan2(homeV.x, homeV.z) - .5;

  const clock = new THREE.Clock(), wp = new THREE.Vector3(), cam = new THREE.Vector3();
  function frame() {
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    if (!drag) { spin.rotation.y += vy * dt; vy += ((reduced ? 0 : .14) - vy) * .02; }
    spin.rotation.x += (tilt - spin.rotation.x) * .08;
    tiles.forEach(o => { o.lift += ((o === hover ? 1 : 0) - o.lift) * .14; o.grp.position.copy(o.dir).multiplyScalar(R + o.lift * .6); o.grp.scale.setScalar(1 + o.lift * .35); });
    // arcs draw out, a light travels home, then they fade and start again
    arcs.forEach(a => {
      const u = reduced ? 1 : ((t * .22 + a.phase) % 1.3);
      const grow = Math.min(1, u / .6);
      a.tube.geometry.setDrawRange(0, Math.floor(a.count * grow / 3) * 3);
      a.tube.material.opacity = u > 1 ? .85 * (1 - (u - 1) / .3) : .85;
      a.dot.visible = u > .02 && u < 1; a.dot.position.copy(a.curve.getPointAt(Math.min(1, grow)));
    });
    // names on the far side of the globe fade out
    camera.getWorldPosition(cam);
    labels.forEach(({ lb, out }) => { wp.copy(out).applyQuaternion(spin.quaternion); lb.material.opacity = THREE.MathUtils.clamp(wp.dot(cam.clone().normalize()) * 3, 0, 1); });
    renderer.render(scene, camera);
  }
  new IntersectionObserver(([en]) => { if (en.isIntersecting) { clock.getDelta(); renderer.setAnimationLoop(frame); } else renderer.setAnimationLoop(null); }, { rootMargin: '120px' }).observe(canvas);
}
