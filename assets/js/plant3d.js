// TZ Bitec Plant 2 (Samgok-ri 137-2, Seonggeo-eup, Cheonan) — interactive 3D view.
// Dimensions in meters, taken from the architectural drawings (A-001 ~ A-003, 2024-04-18):
// main hall 42.24 x 22.1 m, stair cores 4.05 m at both ends, steel frame, 2 floors, max height 11.4 m.
// x = building length (west -> east), z = depth (+z faces the access road and parking side).
import * as THREE from "../vendor/three/three.module.min.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";

const C = {
  panel: 0xdfe3e8, panelDark: 0x464c55, roof: 0x9ea6ae, glass: 0x4f86b8, blue: 0x1d4fb3,
  gravel: 0xdcd6c8, asphalt: 0x5f646b, field: 0xb7b98f, grass: 0x8fae6a, line: 0xffffff,
  neighbor: 0xe9e7e2, neighborRoof: 0x8fb2c9
};
const L = 42.24, D = 22.1, EAVE = 10.2, TOP = 11.4, CORE = 4.05, END = 5.2;

export function mountPlant3D(container, opts = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: !!opts.capture });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xdfe8f1, 180, 420);

  const camera = new THREE.PerspectiveCamera(35, 1, 1, 1500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 25;
  controls.maxDistance = 260;
  controls.target.set(0, 4, 4);
  controls.autoRotate = !reduce && opts.autoRotate !== false;
  controls.autoRotateSpeed = 0.6;

  // Light
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b39c, 1.15));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
  sun.position.set(-60, 90, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 90, bottom: -90, near: 10, far: 300 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  buildGround(scene);
  buildBuilding(scene);
  buildNeighbors(scene);
  buildTrees(scene);
  buildCars(scene);

  // Views
  const views = {
    aerial: [[-70, 62, 92], [4, 3, 6]],
    front: [[6, 12, 78], [2, 5, 0]],
    side: [[95, 22, 30], [6, 5, 2]],
    top: [[8, 150, 52], [8, 0, 4]]
  };
  let tween = null;
  // Tall (phone) screens need the camera further back to fit the building.
  function viewOf(name) {
    const v = views[name], t = new THREE.Vector3(...v[1]), p = new THREE.Vector3(...v[0]);
    const f = camera.aspect < 1 ? 1.45 : 1;
    return { p: p.sub(t).multiplyScalar(f).add(t), t };
  }
  function setView(name) {
    if (!views[name]) return;
    const from = { p: camera.position.clone(), t: controls.target.clone() };
    const to = viewOf(name);
    if (reduce) { camera.position.copy(to.p); controls.target.copy(to.t); kick(); return; }
    tween = { from, to, start: performance.now(), dur: 1100 };
    kick();
  }

  // Render loop: only while visible and something is moving
  let visible = true, raf = 0, idleFrames = 0;
  function frame(now) {
    raf = 0;
    if (tween) {
      const k = Math.min(1, (now - tween.start) / tween.dur), e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(tween.from.p, tween.to.p, e);
      controls.target.lerpVectors(tween.from.t, tween.to.t, e);
      if (k === 1) tween = null;
    }
    const changed = controls.update();
    renderer.render(scene, camera);
    idleFrames = changed || tween || controls.autoRotate ? 0 : idleFrames + 1;
    if (visible && idleFrames < 20) raf = requestAnimationFrame(frame);
  }
  function kick() { idleFrames = 0; if (!raf && visible) raf = requestAnimationFrame(frame); }
  controls.addEventListener("start", () => { controls.autoRotate = false; opts.onAutoRotate && opts.onAutoRotate(false); kick(); });
  controls.addEventListener("change", kick);

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 640 ? 48 : 35;
    camera.updateProjectionMatrix();
    kick();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  { const v = viewOf("aerial"); camera.position.copy(v.p); controls.target.copy(v.t); }
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); });
  io.observe(container);

  return {
    setView,
    setAutoRotate(on) { controls.autoRotate = on && !reduce; kick(); },
    get autoRotate() { return controls.autoRotate; },
    renderNow() { controls.update(); renderer.render(scene, camera); },
    canvas: renderer.domElement
  };
}

/* ---------------- textures ---------------- */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function skyTexture() {
  return canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#8fb6dc"); gr.addColorStop(0.55, "#cfe0ef"); gr.addColorStop(1, "#eef2f4");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
const ribs = (base, line, n) => canvasTex(256, 64, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.fillStyle = line; for (let i = 0; i < n; i++) g.fillRect((i + 0.5) * w / n, 0, 2, h);
});
function signTexture() {
  return canvasTex(512, 160, (g) => {
    g.fillStyle = "#464c55"; g.fillRect(0, 0, 512, 160);
    const bar = (x, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + 26, 22); g.lineTo(x + 52, 22); g.lineTo(x + 26, 138); g.lineTo(x, 138); g.closePath(); g.fill(); };
    bar(30, "#fff"); bar(70, "#fff"); bar(110, "#f0594b");
    g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(196, 28, 3, 104);
    g.fillStyle = "#fff"; g.font = "800 54px Montserrat, Arial, sans-serif"; g.fillText("TZ", 222, 76);
    g.font = "400 50px Montserrat, Arial, sans-serif"; g.fillText("Bitec", 220, 128);
  });
}

/* ---------------- helpers ---------------- */
const mats = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...o }));
  return mats.get(key);
}
function box(scene, w, h, d, x, y, z, material, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = shadow; m.receiveShadow = true;
  scene.add(m); return m;
}
function flat(scene, pts, y, material) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), material);
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  scene.add(m); return m;
}
function strip(scene, path, width, y, material) {
  for (let i = 0; i < path.length - 1; i++) {
    const [x1, z1] = path[i], [x2, z2] = path[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len + width * 0.5, width), material);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(z2 - z1, x2 - x1);
    m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    m.receiveShadow = true; scene.add(m);
  }
}

/* ---------------- site ---------------- */
function buildGround(scene) {
  const field = new THREE.Mesh(new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#b9b78f"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(120,110,70,.12)"; g.lineWidth = 2;
      for (let i = 0; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
    }, [40, 40]), roughness: 1 }));
  field.rotation.x = -Math.PI / 2; field.position.y = -0.05; field.receiveShadow = true;
  scene.add(field);

  // Site boundary (traced from the site plan A-002)
  const site = [[-49, -13.9], [38.5, -13.1], [37.9, -4.1], [42.6, -1.2], [60.6, 2.9], [69.3, -2.9], [84.3, 0.6],
    [82, 33.1], [60, 24.9], [31, 26.1], [-9.6, 21.5], [-20.1, 24.9], [-60.7, 12.2], [-66.5, -3.5], [-63, -7]];
  flat(scene, site, 0.02, mat(C.gravel, { roughness: 1 }));
  // Paved apron in front of the building and the parking court
  flat(scene, [[-66, -3.5], [-44, -10], [-24, -10], [-24, 13], [26, 13], [26, 19], [-9.6, 21.5], [-20.1, 24.9], [-60.7, 12.2]], 0.04, mat(C.asphalt, { roughness: 0.95 }));
  // Lawn strip on the east side (future expansion area)
  flat(scene, [[42, 4], [60, 7], [78, 3], [80, 30], [60, 22], [42, 22]], 0.05, mat(C.grass, { roughness: 1 }));

  // Roads: 6 m access road, main road, east road
  const road = mat(0x50555c, { roughness: 0.9 });
  strip(scene, [[-140, 6], [-60, 20], [-20, 28], [-14, 40], [-13, 62]], 6, 0.03, road);
  strip(scene, [[-200, 64], [200, 64]], 8, 0.03, road);
  strip(scene, [[89, -40], [89, 64]], 6, 0.03, road);
  const lane = mat(0xf2f2f2, { roughness: 0.6 });
  strip(scene, [[-200, 64], [200, 64]], 0.18, 0.06, lane);

  // Parking: 16 stalls in two rows (site plan), white lines
  for (let row = 0; row < 2; row++) {
    const x0 = row === 0 ? -61.5 : -50.5;
    for (let i = 0; i <= 8; i++) box(scene, 5, 0.02, 0.12, x0, 0.05, -8 + i * 2.5, lane, false);
    box(scene, 0.12, 0.02, 20, x0 + (row === 0 ? -2.5 : 2.5), 0.05, 2, lane, false);
  }
  // Retaining wall along the east road
  box(scene, 0.4, 1.6, 33, 83.5, 0, 16, mat(0xb9b4a8));
}

/* ---------------- building ---------------- */
function buildBuilding(scene) {
  const panel = new THREE.MeshStandardMaterial({ map: ribs("#dfe3e8", "#c6ccd3", 24), roughness: 0.7, metalness: 0.1 });
  const panelD = new THREE.MeshStandardMaterial({ map: ribs("#464c55", "#3b4048", 10), roughness: 0.65, metalness: 0.15 });
  const glass = mat(C.glass, { roughness: 0.15, metalness: 0.55, envMapIntensity: 1 });
  const frame = mat(0x2f343b, { roughness: 0.5 });
  const blue = mat(C.blue, { roughness: 0.45 });

  // Main hall (light panels)
  box(scene, L - END * 2, EAVE, D, 0, 0, 0, panel);
  // Dark end bays, full height to the parapet
  for (const s of [-1, 1]) box(scene, END, TOP, D + 0.3, s * (L / 2 - END / 2), 0, 0, panelD);
  // Stair cores (4.05 m) at both short ends
  for (const s of [-1, 1]) box(scene, CORE, TOP - 0.4, 7.5, s * (L / 2 + CORE / 2), 0, -0.3, panelD);

  // Low gable roof between the end bays (ridge along x)
  const rw = L - END * 2, rise = 1.1;
  const half = Math.hypot(D / 2 + 0.4, rise);
  const ang = Math.atan2(rise, D / 2 + 0.4);
  const roofMat = new THREE.MeshStandardMaterial({ map: ribs("#a3aab2", "#8b939c", 40), roughness: 0.55, metalness: 0.35 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.25, half), roofMat);
    m.position.set(0, EAVE + rise / 2, s * (D / 4 + 0.2));
    m.rotation.x = s * ang;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  // Gable infill on the inner faces of the end bays is hidden by the taller end bays.

  // Front facade (+z): vertical slit windows between the end bays
  const fz = D / 2 + 0.02, bz = -D / 2 - 0.02;
  const slits = 5;
  for (let i = 0; i < slits; i++) {
    const x = -rw / 2 + (i + 1) * rw / (slits + 1);
    for (const z of [fz, bz]) {
      box(scene, 0.75, 7.2, 0.08, x, 1.6, z, glass, false);
    }
  }
  // Corner curtain walls on both end bays (front and outer side), two storeys
  for (const s of [-1, 1]) {
    const cx = s * (L / 2 - END / 2);
    box(scene, END - 1.0, 8.6, 0.1, cx + s * 0.1, 0.6, fz + 0.15, glass, false);
    for (let k = 1; k < 4; k++) box(scene, 0.08, 8.6, 0.14, cx - (END - 1) / 2 + k * (END - 1) / 4 + s * 0.1, 0.6, fz + 0.17, frame, false);
    box(scene, END - 1.0, 0.12, 0.16, cx + s * 0.1, 4.6, fz + 0.17, frame, false);
    // Blue canopy over the entrance and a band at 2F
    box(scene, END + 0.6, 0.35, 1.6, cx, 3.2, fz + 0.9, blue);
    box(scene, END + 0.2, 0.3, 0.5, cx, 8.4, fz + 0.4, blue);
    // Side glazing on the stair cores
    box(scene, 0.1, 7.6, 3.2, s * (L / 2 + CORE + 0.03), 0.8, 0.5, glass, false);
  }
  // Rear (north) glazing on end bays
  for (const s of [-1, 1]) box(scene, 2.4, 6.4, 0.1, s * (L / 2 - END / 2), 1.6, bz - 0.15, glass, false);

  // Sign: TZ Bitec on the east end bay, above the canopy
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6 }));
  sign.position.set(L / 2 - END / 2, 9.8, fz + 0.2);
  scene.add(sign);

  // Loading doors on the rear and front of the main hall
  box(scene, 4, 4.5, 0.1, -6, 0, fz + 0.02, mat(0xb8bec6, { roughness: 0.5 }), false);
  box(scene, 4, 4.5, 0.1, 6, 0, bz - 0.02, mat(0xb8bec6, { roughness: 0.5 }), false);

  // Floor slab edge line at 2F
  box(scene, rw, 0.12, 0.06, 0, 5.1, fz + 0.05, mat(0xc9ced5), false);

  // Wastewater treatment unit and rainwater tank (site plan)
  box(scene, 3, 1.2, 2.2, -36, 0, 13, mat(0x9aa3ab));
  box(scene, 6.5, 0.6, 12.3, 72, 0, 18, mat(0x7f878f));
}

/* ---------------- context ---------------- */
function buildNeighbors(scene) {
  const wall = mat(C.neighbor), roofA = mat(0x9fc0d4, { roughness: 0.7 }), roofB = mat(0xb5c9b8, { roughness: 0.7 }), roofC = mat(0xb87b73, { roughness: 0.8 });
  const shed = (w, d, h, x, z, roof, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    const rise = d * 0.12, half = Math.hypot(d / 2 + 0.5, rise), ang = Math.atan2(rise, d / 2 + 0.5);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.3, half), roof);
      r.position.set(0, h + rise / 2, s * (d / 4 + 0.25)); r.rotation.x = s * ang;
      r.castShadow = r.receiveShadow = true; g.add(r);
    }
    const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), wall);
      m.rotation.y = Math.PI / 2; m.position.set(s * w / 2, h, 0); g.add(m);
    }
  };
  shed(62, 20, 7, -6, -30, roofB);
  shed(58, 24, 8, -14, -58, roofA);
  shed(36, 16, 6, -78, -12, roofC, 0.5);
  shed(22, 12, 5, 60, -28, wall);
}
function buildTrees(scene) {
  const trunk = mat(0x6b5a45), leaf = mat(0x5f8f4a, { roughness: 0.9 }), leaf2 = mat(0x4f7d3f, { roughness: 0.9 }), blossom = mat(0xf4f1f3, { roughness: 0.9 });
  const tree = (x, z, s = 1, kind = 0) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 2.2 * s, 6), trunk);
    t.position.set(x, 1.1 * s, z); t.castShadow = true; scene.add(t);
    const m = kind === 2 ? blossom : kind ? leaf2 : leaf;
    const c = kind === 1 ? new THREE.Mesh(new THREE.ConeGeometry(1.4 * s, 4.8 * s, 7), m) : new THREE.Mesh(new THREE.IcosahedronGeometry(2 * s, 1), m);
    c.position.set(x, (kind === 1 ? 4.2 : 3.6) * s, z); c.castShadow = true; scene.add(c);
  };
  // East lawn edge: mixed trees with spring blossoms (as in the architect's rendering)
  [[44, 8, 1, 0], [52, 10, 1.1, 2], [60, 8, 1, 0], [68, 6, 1.2, 2], [76, 5, 1, 0], [79, 14, 1, 2], [80, 24, 1.1, 0],
   [46, 21, 1, 2], [56, 23, 1, 0], [66, 25, 1.1, 2], [40, -10, 1, 0], [24, -12, 0.9, 0], [-30, -12, 1, 0], [-40, -12, 1, 0]]
    .forEach(([x, z, s, k]) => tree(x, z, s, k));
  // Conifer hedge along the south road
  for (let x = -38; x <= -16; x += 3) tree(x, 23 + (x + 38) * 0.08, 0.8, 1);
}
function buildCars(scene) {
  const colors = [0xffffff, 0xe8e8e8, 0x2b2f36, 0x9aa1aa, 0xffffff, 0x41536b, 0xffffff, 0x8b1e1e, 0xdfe2e6];
  const glass = mat(0x23303d, { roughness: 0.2, metalness: 0.4 });
  const occupied = [[-61.5, 0], [-61.5, 1], [-61.5, 3], [-61.5, 4], [-61.5, 6], [-50.5, 0], [-50.5, 2], [-50.5, 3], [-50.5, 5]];
  occupied.forEach(([x, i], n) => {
    const z = -6.75 + i * 2.5;
    box(scene, 4.3, 0.85, 1.8, x, 0.25, z, mat(colors[n % colors.length], { roughness: 0.35, metalness: 0.4 }));
    box(scene, 2.2, 0.6, 1.6, x + 0.2, 1.1, z, glass);
  });
}
