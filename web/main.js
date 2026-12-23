import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .55)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: kampung street at night (original) ----------
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, glint: { value: new THREE.Color() } };

const groundMat = texM(P.grass(21), 50, 50, '#6f8f5e');
const ground = add(new THREE.PlaneGeometry(500, 500), groundMat, 0, -0.02, 0, world, { cast: false });
ground.rotation.x = -Math.PI / 2;
const roadMat = texM(P.dirt(22), 30, 2, '#a08a6e');
const road = add(new THREE.PlaneGeometry(110, 4.8), roadMat, 0, 0.01, 0, world, { cast: false });
road.rotation.x = -Math.PI / 2;
for (const s of [-1, 1]) add(tbox(110, 0.14, 0.3, 2), M.stone, 0, 0.07, s * 2.55, world, { cast: false });

// painted sign texture (diegetic text, reads correctly)
const signTex = (text, bg = '#fdf6e0', fg = '#3a2c20', sub = '') => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = fg; g.lineWidth = 14; g.strokeRect(14, 14, 996, 228);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 96px Arial'; g.fillText(text, 512, sub ? 96 : 128);
  if (sub) { g.font = '700 58px Arial'; g.fillText(sub, 512, 188); }
  const t = P.tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
const signMat = (text, bg, fg, sub) => new THREE.MeshToonMaterial({ gradientMap: grad, map: signTex(text, bg, fg, sub) });

const litMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
const darkWinMat = toon({ color: '#1d2438' });
const litWindows = [], doors = [], doorEnvelopes = [];
const wallMats = [texM(P.plaster(31, 42), 1, 1), texM(P.plaster(32, 95), 1, 1), texM(P.plaster(33, 200), 1, 1), texM(P.planks(34), 1, 1)];
const roofMats = [toon({ color: '#8a4a3a' }), toon({ color: '#6e4a5a' }), toon({ color: '#4a5a6e' }), toon({ color: '#7a5a34' })];

function house(x, z, rotY, i, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; world.add(g);
  const w = opts.w || 5.2, d = opts.d || 4.2, h = opts.h || 3.1;
  add(tbox(w, h, d, 2), opts.wall || wallMats[i % wallMats.length], 0, h / 2, 0, g);
  add(tbox(w + 0.3, 0.35, d + 0.3, 2), M.stone, 0, 0.17, 0, g);
  // tiled kampung roof: two slabs + ridge
  const rm = opts.roof || roofMats[i % roofMats.length];
  for (const s of [-1, 1]) {
    const slab = add(tbox(w + 1.1, 0.16, d / 2 + 1.0, 2), rm, 0, h + 0.78, s * (d / 4 + 0.18), g);
    slab.rotation.x = -s * 0.62;
  }
  add(tbox(w + 1.15, 0.22, 0.34, 2), rm, 0, h + 1.42, 0, g);
  for (const s of [-1, 1]) { // gable triangles
    const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, 1.42); sh.closePath();
    const gab = add(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }), opts.wall || wallMats[i % wallMats.length], s * (w / 2 - 0.07), h, 0, g);
    gab.rotation.y = Math.PI / 2;
  }
  // door on a hinge pivot (front face z = d/2)
  const pivot = new THREE.Group(); pivot.position.set(-0.55, 0, d / 2 + 0.04); g.add(pivot);
  const door = add(box(1.1, 2.15, 0.09), opts.doorMat || M.door, 0.55, 1.08, 0, pivot);
  add(new THREE.SphereGeometry(0.055, 8, 8), M.bronze, 0.95, 1.05, 0.09, pivot);
  add(box(1.3, 2.35, 0.06), M.wood, 0, 1.17, d / 2 + 0.01, g, { cast: false });
  doors.push(pivot);
  // windows (lit at night until the kampung shuts them)
  for (const s of [-1, 1]) {
    const win = add(box(0.85, 0.95, 0.07), litMat, s * w * 0.31, h * 0.58, d / 2 + 0.04, g, { cast: false });
    add(box(0.95, 0.09, 0.09), M.wood, s * w * 0.31, h * 0.58, d / 2 + 0.06, g, { cast: false });
    add(box(0.09, 1.05, 0.09), M.wood, s * w * 0.31, h * 0.58, d / 2 + 0.06, g, { cast: false });
    litWindows.push(win);
  }
  // envelope slipped at the door base (shown by worldState count)
  const env = add(box(0.62, 0.4, 0.03), toon({ color: '#fdfbf4' }), 0.1, 0.22, d / 2 + 0.16, g, { cast: false });
  env.rotation.x = -0.35; env.visible = false; doorEnvelopes.push(env);
  // porch step + pots
  add(tbox(1.7, 0.18, 0.8, 2), M.stone, 0, 0.09, d / 2 + 0.45, g);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 10), toon({ color: '#a85a3a' }), s * (w / 2 - 0.45), 0.17, d / 2 + 0.4, g);
    const bush = add(new THREE.SphereGeometry(0.34, 10, 8), M.bush, s * (w / 2 - 0.45), 0.55, d / 2 + 0.4, g);
    bush.scale.y = 0.8;
  }
  return g;
}
// main row facing the street (fronts toward +z / camera side)
house(-12, -7.2, 0, 0); house(-6, -7.2, 0, 1); house(0, -7.2, 0, 2); house(12, -7.2, 0, 3); house(18, -7.2, 0, 0);
house(-18, -7.2, 0, 2); house(24, -7.2, 0, 1);
// opposite row (backs to most cameras, fronts for wide shots)
house(-15, 8.4, Math.PI, 3); house(-3, 8.4, Math.PI, 0); house(9, 8.4, Math.PI, 2); house(21, 8.4, Math.PI, 1);

// warung jamu Bu Sari at x=6 (front toward street)
const warung = new THREE.Group(); warung.position.set(6, 0, -7.2); world.add(warung);
{
  add(tbox(5.6, 3.0, 4.2, 2), wallMats[1], 0, 1.5, 0, warung);
  for (const s of [-1, 1]) { const slab = add(tbox(6.7, 0.16, 3.1, 2), roofMats[0], 0, 3.78, s * 1.23, warung); slab.rotation.x = -s * 0.62; }
  add(tbox(6.75, 0.22, 0.34, 2), roofMats[0], 0, 4.42, 0, warung);
  const sign = add(box(4.6, 1.05, 0.1), signMat('WARUNG JAMU', '#fdf6e0', '#6b3c1e', 'BU SARI'), 0, 3.05, 2.32, warung, { cast: false });
  // awning + counter + jamu bottles
  const awn = add(tbox(5.4, 0.1, 1.7, 2), toon({ color: '#3f7a5a' }), 0, 2.55, 2.75, warung); awn.rotation.x = 0.32;
  add(tbox(4.8, 1.05, 0.8, 2), M.wood, 0, 0.53, 2.55, warung);
  const bottleCols = ['#c9862b', '#7a9a3a', '#a83a4a', '#d9b13a', '#5a8a7a', '#c96a2b'];
  const rb = P.rng(55);
  for (let i = 0; i < 14; i++) {
    const bx = -2.1 + i * 0.32, bh = 0.34 + rb() * 0.22;
    add(new THREE.CylinderGeometry(0.085, 0.1, bh, 10), toon({ color: bottleCols[i % bottleCols.length] }), bx, 1.06 + bh / 2, 2.5 + (i % 2) * 0.22, warung);
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), M.wood, bx, 1.11 + bh, 2.5 + (i % 2) * 0.22, warung);
  }
  const pivot = new THREE.Group(); pivot.position.set(-2.35, 0, 2.14); warung.add(pivot);
  add(box(1.05, 2.1, 0.09), M.door, 0.53, 1.05, 0, pivot); doors.push(pivot);
  const win = add(box(1.5, 1.0, 0.07), litMat, 1.55, 1.85, 2.14, warung, { cast: false }); litWindows.push(win);
  const env = add(box(0.62, 0.4, 0.03), toon({ color: '#fdfbf4' }), 0.9, 1.12, 2.75, warung, { cast: false });
  env.rotation.x = -Math.PI / 2 + 0.15; env.visible = false; doorEnvelopes.push(env);
}
// rolling shutter + TUTUP sign (worldState lowers it)
const shutter = add(tbox(4.9, 2.3, 0.08, 2), texM(P.planks(41), 2, 1, '#9aa4ae'), 6, 3.6, -4.55, world);
const tutupSign = add(box(1.7, 0.62, 0.06), signMat('TUTUP', '#b8282b', '#ffffff'), 6, 1.9, -4.42, world, { cast: false });
tutupSign.visible = false;

// mosque with dome + minaret at the far end
const mosque = new THREE.Group(); mosque.position.set(-24, 0, -11); mosque.rotation.y = 0.25; world.add(mosque);
{
  add(tbox(8, 4.2, 6.5, 2), texM(P.plaster(36, 130), 1, 1), 0, 2.1, 0, mosque);
  for (const s of [-1, 1]) { const slab = add(tbox(9.2, 0.18, 4.4, 2), toon({ color: '#3f7a5a' }), 0, 5.0, s * 1.7, mosque); slab.rotation.x = -s * 0.55; }
  const dome = add(new THREE.SphereGeometry(2.1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), toon({ color: '#2e8a5e' }), 0, 5.6, 0, mosque);
  dome.scale.y = 1.15;
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), M.bronze, 0, 8.4, 0, mosque);
  const cres = add(new THREE.TorusGeometry(0.42, 0.09, 8, 24, Math.PI * 1.45), M.bronze, 0, 9.15, 0, mosque);
  cres.rotation.z = Math.PI * 0.78;
  for (let i = -1; i <= 1; i++) { const win = add(box(1.0, 1.7, 0.07), litMat, i * 2.4, 2.2, 3.29, mosque, { cast: false }); litWindows.push(win); }
  const min = new THREE.Group(); min.position.set(5.6, 0, 1.5); mosque.add(min);
  add(tbox(1.5, 1.2, 1.5, 2), M.stone, 0, 0.6, 0, min);
  add(new THREE.CylinderGeometry(0.55, 0.72, 7.6, 12), texM(P.plaster(37, 130), 1, 2), 0, 5.0, 0, min);
  add(new THREE.CylinderGeometry(1.0, 1.0, 0.28, 12), toon({ color: '#3f7a5a' }), 0, 8.9, 0, min);
  add(new THREE.ConeGeometry(0.95, 1.9, 12), toon({ color: '#2e8a5e' }), 0, 9.95, 0, min);
  const horn = add(new THREE.ConeGeometry(0.42, 0.8, 12, 1, true), M.iron, 0.85, 8.35, 0, min);
  horn.rotation.z = Math.PI / 2.3;
}

// graveyard at the east end
const grave = new THREE.Group(); grave.position.set(19.5, 0, -4.6); world.add(grave);
const openGrave = new THREE.Group(); grave.add(openGrave);
{
  const rg = P.rng(66);
  for (let i = 0; i < 9; i++) {
    const gx = -3.4 + (i % 3) * 3.1 + rg() * 0.7, gz = -1.8 + Math.floor(i / 3) * 1.9 + rg() * 0.5;
    const mound = add(new THREE.SphereGeometry(0.95, 12, 8), texM(P.grass(23), 2, 2, '#5e7f52'), gx, -0.55, gz, grave, { cast: false });
    mound.scale.set(1, 0.75, 1.5);
    add(tbox(0.55, 0.85, 0.14, 2), M.stone, gx, 0.42, gz - 1.05, grave);
    const cap = add(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12, 1, false, 0, Math.PI), M.stone, gx, 0.85, gz - 1.05, grave);
    cap.rotation.z = Math.PI / 2; cap.rotation.y = Math.PI / 2;
  }
  // the pocong's own grave, standing open at the end
  const hole = add(box(1.15, 0.1, 2.3), toon({ color: '#14100c' }), 3.6, 0.06, 0.6, openGrave, { cast: false });
  add(tbox(0.55, 0.85, 0.14, 2), M.stone, 3.6, 0.42, -0.75, openGrave);
  const pile = add(new THREE.ConeGeometry(0.85, 0.7, 12), texM(P.dirt(24), 2, 2), 4.9, 0.35, 0.7, openGrave);
  // frangipani tree
  const trunk = add(new THREE.CylinderGeometry(0.16, 0.3, 2.6, 8), M.trunk, -4.6, 1.3, -2.4, grave); trunk.rotation.z = 0.14;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    const br = add(new THREE.CylinderGeometry(0.07, 0.13, 1.7, 6), M.trunk, -4.6 + Math.cos(a) * 0.75, 3.1, -2.4 + Math.sin(a) * 0.75, grave);
    br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8);
    const blob = add(new THREE.SphereGeometry(0.72, 10, 8), toon({ color: '#3f6b36' }), -4.6 + Math.cos(a) * 1.45, 3.75, -2.4 + Math.sin(a) * 1.45, grave);
    blob.scale.y = 0.7;
    for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(0.07, 6, 6), toon({ color: '#fdf3f6' }), -4.6 + Math.cos(a) * 1.45 + (rg() - 0.5), 3.55 + rg() * 0.5, -2.4 + Math.sin(a) * 1.45 + (rg() - 0.5), grave, { cast: false });
  }
  for (let i = 0; i < 12; i++) add(tbox(0.09, 0.85, 0.09, 1), M.wood, -5.4 + i * 1.05, 0.42, 2.6, grave);
  add(tbox(12.4, 0.09, 0.07, 2), M.wood, 0.4, 0.72, 2.6, grave);
}

// street lamps (main lamp at x=0 flickers in the reveal)
const lamps = [];
function lamp(x, z, main = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
  add(new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8), M.iron, 0, 2.2, 0, g);
  const arm = add(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 6), M.iron, 0, 4.42, -Math.sign(z) * 0.5, g);
  arm.rotation.x = Math.PI / 2;
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe9b0' });
  const bulb = add(new THREE.SphereGeometry(0.21, 14, 12), bulbMat, 0, 4.28, -Math.sign(z) * 1.0, g, { cast: false });
  bulb.userData.ndSkip = true;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: P.tex(P.radial('255,220,150', 0.85)), transparent: true, depthWrite: false, fog: false }));
  glow.position.copy(bulb.position); glow.userData.ndSkip = true; glow.renderOrder = 3; g.add(glow);
  lamps.push({ bulb, bulbMat, glow, main });
  return g;
}
lamp(-12, 2.9); lamp(0, 2.9, true); lamp(12, 2.9); lamp(-6, -3.1); lamp(6, -3.1); lamp(18, 2.9);

// banana + shade trees between houses
function banana(x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  const tr = add(new THREE.CylinderGeometry(0.14, 0.22, 3.2, 8), toon({ color: '#7a9a4e' }), 0, 1.6, 0, g); tr.rotation.z = 0.06;
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = add(new THREE.ConeGeometry(0.34, 2.6, 5), toon({ color: i % 2 ? '#4e7f3a' : '#5d8f42' }), Math.cos(a) * 0.95, 3.55, Math.sin(a) * 0.95, g);
    leaf.scale.set(1, 1, 0.28); leaf.rotation.set(Math.sin(a) * 1.05, -a, -Math.cos(a) * 1.05);
  }
}
banana(-9.2, -4.6); banana(-3.1, -4.8, 0.85); banana(3.2, -4.7); banana(9.4, -4.6, 0.9); banana(15.2, -4.8);
banana(-16, 4.9, 0.95); banana(4.5, 5.0); banana(16.5, 4.9, 0.85);
const rt = P.rng(77);
for (let i = 0; i < 26; i++) {
  const x = -42 + rt() * 92, z = (rt() < 0.5 ? -1 : 1) * (13 + rt() * 22);
  const h = 5 + rt() * 4;
  add(new THREE.CylinderGeometry(0.18, 0.3, h * 0.55, 6), M.trunk, x, h * 0.27, z, world);
  const c = add(new THREE.SphereGeometry(1, 10, 8), i % 3 ? M.cypress : M.pine, x, h * 0.72, z, world);
  c.scale.set(1.6 + rt(), h * 0.34, 1.6 + rt());
}
// fences + bamboo poles along the street
for (let x = -30; x <= 30; x += 2.2) {
  if (Math.abs(x % 12) < 1.2) continue;
  add(tbox(0.08, 0.8, 0.08, 1), M.wood, x, 0.4, -3.35, world);
}
add(tbox(62, 0.07, 0.06, 2), M.wood, 0, 0.68, -3.35, world);
// background hills + mountains
for (let i = 0; i < 14; i++) {
  const a = rt() * Math.PI * 2, d = 150 + rt() * 150;
  const h = add(new THREE.SphereGeometry(42 + rt() * 42, 20, 10), i % 2 ? M.hill : M.hillFar, Math.cos(a) * d, -14, Math.sin(a) * d, world, { cast: false });
  h.scale.y = 0.5 + rt() * 0.3;
}
for (let i = 0; i < 10; i++) {
  const a = rt() * Math.PI * 2, d = 480 + rt() * 220, hh = 110 + rt() * 110, rr = 100 + rt() * 70;
  add(new THREE.ConeGeometry(rr, hh, 7), M.mount, Math.cos(a) * d, hh / 2 - 6, Math.sin(a) * d, world, { cast: false });
}
// stars (small ink-free spheres on the dome)
{
  const starGeo = new THREE.SphereGeometry(1.6, 6, 6);
  const starMat = new THREE.MeshBasicMaterial({ color: '#eef2ff', fog: false });
  const rs = P.rng(99);
  for (let i = 0; i < 90; i++) {
    const a = rs() * Math.PI * 2, e = 0.25 + rs() * 1.2, d = 850;
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d);
    s.userData.ndSkip = true; s.renderOrder = -1; scene.add(s);
  }
}
// clouds: painted billboards far away (no fog, no ink), tinted for night
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false, color: '#7782a8' }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 140 + r() * 170, Math.sin(a) * d); m.scale.setScalar(170 + r() * 150);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }

// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(140., 520., d)*.8);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

function worldState(S, f) {
  // doors swing shut as the kampung hides (S.doorClose 0=open .. 1=shut)
  doors.forEach((d, i) => { d.rotation.y = -0.95 * (1 - (S.doorClose ?? 0)) * (i % 2 ? 0.85 : 1); });
  // lit windows go dark one by one (S.windowsLit = fraction still lit)
  litWindows.forEach((w, i) => { w.material = (i / litWindows.length) < (S.windowsLit ?? 1) ? litMat : darkWinMat; });
  // envelopes accumulate at doors (S.envelopes = count visible)
  doorEnvelopes.forEach((e, i) => { e.visible = i < (S.envelopes ?? 0); });
  // warung shutter lowers (S.shutter 0=open .. 1=closed)
  const sh = S.shutter ?? 0;
  shutter.position.y = 3.6 - sh * 1.55; shutter.scale.y = 0.25 + sh * 0.75;
  tutupSign.visible = sh > 0.75;
  // street lamps; the main lamp flickers on S.lamp (0..1 brightness)
  for (const L of lamps) {
    const b = L.main ? (S.lamp ?? 1) : 0.92;
    L.bulbMat.color.setRGB(0.35 + 0.65 * b, 0.3 + 0.61 * b, 0.22 + 0.47 * b);
    L.glow.material.opacity = 0.15 + 0.75 * b;
    L.glow.scale.setScalar(0.55 + 0.6 * b);
    L.glow.quaternion.copy(camera.quaternion);
  }
  openGrave.visible = S.graveOpen !== false;
}

function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}

const helmetState = () => {};

const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const W_ = worldAt(f); worldState(W_, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  helmetState(W_.helmet);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  // pass A: colour
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  // pass B: normal + depth
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  // ink + grade
  const D = dofAt(f);
  inkU.px.value = 2.5; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  // lens
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
