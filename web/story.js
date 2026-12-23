// Shot plan for "Pocong Keliling" (original horror short, kit Cartoon Style) — timed to voice.mp3 (45.08 s, 30 fps).
// Phrases: 0-134 hook | 146-216 rule | 231-310 Pak Darma | 322-383 pagi/lonceng | 396-492 Bu Sari |
// 502-557 warung tutup | 571-670 warga menutup pintu | 682-791 anak + anjing | 803-938 alamat/ketuk |
// 950-1014 sebulan | 1029-1105 surat terakhir | 1116-1231 amplop dibuka | 1243-1347 tidak pulang.
export const FPS = 30, TOTAL = 1352, DECK = 0;
export const SHOTS = [
  { id: 'hook', a: 0, b: 145, light: 'night' },
  { id: 'rule', a: 146, b: 230, light: 'night' },
  { id: 'darma', a: 231, b: 321, light: 'night' },
  { id: 'pagi', a: 322, b: 395, light: 'dawn' },
  { id: 'sari', a: 396, b: 501, light: 'night' },
  { id: 'tutup', a: 502, b: 570, light: 'grey' },
  { id: 'warga', a: 571, b: 681, light: 'night' },
  { id: 'anak', a: 682, b: 802, light: 'night' },
  { id: 'alamat', a: 803, b: 949, light: 'night' },
  { id: 'sebulan', a: 950, b: 1028, light: 'night' },
  { id: 'terakhir', a: 1029, b: 1115, light: 'lampnight' },
  { id: 'buka', a: 1116, b: 1231, light: 'lampnight' },
  { id: 'pulang', a: 1232, b: 1351, light: 'end' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

// ---------- lights ----------
export const LIGHTS = {
  night: { az: -90, el: 38, sky: '#33406e', ground: '#1e2a22', hemi: 0.78, sun: '#bcd0ff', sunI: 1.55, fog: '#232c4a', fogNear: 45, fogFar: 270,
    skyTop: '#0e1430', skyHor: '#3a4670', sunDisc: '#f4f6ff', sunSize: 0.0042, sat: 1.04, vig: 0.34, shadowExt: 26,
    waterDeep: '#1d2c4a', waterShal: '#33477a', glint: '#dfe8ff' },
  dawn: { az: -62, el: 15, sky: '#9aa2c4', ground: '#4a4438', hemi: 0.98, sun: '#ffc98a', sunI: 2.1, fog: '#c2aca0', fogNear: 55, fogFar: 340,
    skyTop: '#5a6aa8', skyHor: '#ffc98a', sunDisc: '#fff0c8', sunSize: 0.004, sat: 1.06, vig: 0.26, shadowExt: 26,
    waterDeep: '#3d5a86', waterShal: '#d99a6e', glint: '#ffe2a8' },
  grey: { az: -62, el: 22, sky: '#8a94a8', ground: '#3e4238', hemi: 0.92, sun: '#d8dce2', sunI: 1.45, fog: '#8a929e', fogNear: 45, fogFar: 280,
    skyTop: '#55627a', skyHor: '#b8bcc0', sat: 0.8, vig: 0.3, shadowExt: 24,
    waterDeep: '#3a4a5e', waterShal: '#7a8a9a', glint: '#e2e8ee' },
  lampnight: { az: -90, el: 38, sky: '#2c3862', ground: '#1a241e', hemi: 0.64, sun: '#bcd0ff', sunI: 1.15, fog: '#1d2542', fogNear: 34, fogFar: 210,
    skyTop: '#0c1228', skyHor: '#323e66', sunDisc: '#f4f6ff', sunSize: 0.0042, sat: 1.05, vig: 0.42, shadowExt: 20,
    waterDeep: '#1d2c4a', waterShal: '#33477a', glint: '#dfe8ff' },
  end: { az: -90, el: 34, sky: '#2a3358', ground: '#18201c', hemi: 0.62, sun: '#aebfe8', sunI: 1.25, fog: '#1c2440', fogNear: 16, fogFar: 135,
    skyTop: '#0a1024', skyHor: '#2c3860', sunDisc: '#eef2ff', sunSize: 0.0042, sat: 0.98, vig: 0.45, shadowExt: 26,
    waterDeep: '#1d2c4a', waterShal: '#33477a', glint: '#dfe8ff' },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
const CAMS = {
  hook: [
    { f: 0, pos: [1.9, 1.95, 3.4], look: [-1.9, 1.55, -0.5], fov: 36 },
    { f: 42, pos: [2.1, 2.0, 3.8], look: [-0.9, 1.5, -0.5], fov: 37 },
    { f: 104, pos: [-6.5, 3.6, 9.5], look: [0.2, 1.2, -2.2], fov: 46 },
    { f: 145, pos: [-6.9, 3.7, 9.8], look: [0.2, 1.2, -2.2], fov: 45 },
  ],
  rule: [
    { f: 146, pos: [0.5, 1.75, 4.9], look: [0, 1.35, -0.6], fov: 38 },
    { f: 230, pos: [0.2, 1.7, 4.4], look: [0, 1.35, -0.6], fov: 36 },
  ],
  darma: [
    { f: 231, pos: [-3.9, 1.85, 1.8], look: [-6, 1.3, -4.3], fov: 40 },
    { f: 321, pos: [-4.3, 1.8, 1.4], look: [-6, 1.25, -4.3], fov: 38 },
  ],
  pagi: [
    { f: 322, pos: [-13.5, 2.5, 4.5], look: [-20, 2.6, -8], fov: 44 },
    { f: 395, pos: [-14.2, 2.7, 4.9], look: [-20.5, 2.7, -8.5], fov: 42 },
  ],
  sari: [
    { f: 396, pos: [8.9, 2.05, 2.1], look: [6, 1.5, -4.6], fov: 42 },
    { f: 501, pos: [8.5, 2.0, 1.7], look: [6, 1.45, -4.6], fov: 40 },
  ],
  tutup: [
    { f: 502, pos: [3.0, 1.95, 2.6], look: [6, 1.6, -4.8], fov: 42 },
    { f: 570, pos: [3.4, 1.9, 2.2], look: [6, 1.55, -4.8], fov: 40 },
  ],
  warga: [
    { f: 571, pos: [-8, 3.1, 9], look: [0.5, 1.25, -3], fov: 48 },
    { f: 681, pos: [-7.4, 3.0, 8.6], look: [1.2, 1.25, -3], fov: 46 },
  ],
  anak: [
    { f: 682, pos: [2.9, 1.75, 5.1], look: [-0.7, 1.2, -1.6], fov: 44 },
    { f: 802, pos: [2.5, 1.7, 4.7], look: [-0.9, 1.2, -1.8], fov: 42 },
  ],
  alamat: [
    { f: 803, pos: [14.6, 1.9, 1.6], look: [12, 1.35, -4.2], fov: 40 },
    { f: 949, pos: [14.9, 1.95, 1.9], look: [12.8, 1.3, -3.6], fov: 41 },
  ],
  sebulan: [
    { f: 950, pos: [-13.5, 3.3, 9.8], look: [-8, 1.2, -2.6], fov: 47 },
    { f: 1028, pos: [4.5, 3.3, 9.8], look: [9.5, 1.2, -2.6], fov: 47 },
  ],
  terakhir: [
    { f: 1029, pos: [3.7, 2.2, 7.2], look: [0, 1.65, 1.4], fov: 39 },
    { f: 1115, pos: [3.1, 2.05, 6.5], look: [0, 1.6, 1.4], fov: 37 },
  ],
  buka: [
    { f: 1116, pos: [0.6, 1.8, 6.7], look: [-0.1, 1.45, 2.2], fov: 37 },
    { f: 1186, pos: [0.45, 1.75, 6.2], look: [-0.1, 1.45, 2.2], fov: 35 },
    { f: 1231, pos: [0.35, 1.72, 5.9], look: [-0.1, 1.45, 2.2], fov: 34, roll: -3 },
  ],
  pulang: [
    { f: 1232, pos: [15.5, 2.5, 7.5], look: [22.5, 1.4, -3], fov: 44 },
    { f: 1351, pos: [12, 4.4, 13.5], look: [24, 1.3, -3], fov: 46 },
  ],
};
const KICKS = [{ f: 880, a: 0.02 }, { f: 895, a: 0.02 }, { f: 910, a: 0.025 }, { f: 1186, a: 0.055 }, { f: 1194, a: 0.035 }];
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  let c;
  if (f <= K[0].f) c = { ...K[0] };
  else if (f >= K[K.length - 1].f) c = { ...K[K.length - 1] };
  else for (let i = 0; i < K.length - 1; i++) if (f >= K[i].f && f <= K[i + 1].f) {
    const t = smooth((f - K[i].f) / (K[i + 1].f - K[i].f)), a = K[i], b = K[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll || 0, b.roll || 0, t) };
  }
  for (const k of KICKS) { const d = f - k.f; if (d >= 0 && d < 7) { const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7); c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2]; c.roll = (c.roll || 0) + s * 20; } }
  c.flash = f >= 1186 && f < 1190 ? 0.32 * (1 - (f - 1186) / 4) : 0;
  c.shadowAt = c.look;
  return c;
};

// ---------- lens ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FOCUS = {
  hook: [-1, 1.5, -0.5], rule: [-0.4, 1.4, 0.6], darma: [-6, 1.3, -4], pagi: [-17, 1.6, -4],
  sari: [6.4, 1.5, -4.6], tutup: [6, 1.6, -4.8], warga: [-1, 1.3, -1], anak: [-1.2, 1.1, 0.4],
  alamat: [12, 1.35, -3.9], sebulan: [0, 1.2, -1.4], terakhir: [0, 1.6, 1.5], buka: [-0.2, 1.45, 2.4],
  pulang: [22.5, 1.3, -2.6],
};
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const wide = ['warga', 'sebulan', 'pulang', 'pagi'].includes(S.id);
  return { focus: dist(C.pos, FOCUS[S.id]), cinf: wide ? 4.5 : S.id === 'buka' ? 12 : 9 };
};

// ---------- world state ----------
export const worldAt = (f) => {
  const S = shotAt(f);
  const W = { doorClose: 0.82, windowsLit: 1, envelopes: 0, shutter: 0, lamp: 1, graveOpen: true };
  if (S.light === 'dawn') W.windowsLit = 0.45;
  if (f >= 502) { W.shutter = smooth(ramp(f, 510, 558)); W.windowsLit = 0.3; }
  if (S.id === 'warga') {
    W.doorClose = lerp(0.12, 1, smooth(ramp(f, 588, 652)));
    W.windowsLit = lerp(1, 0.12, smooth(ramp(f, 596, 668)));
  } else if (f > 681) { W.doorClose = 1; W.windowsLit = 0.22; }
  if (S.id === 'sebulan') W.envelopes = Math.round(lerp(1, 9, ramp(f, 958, 1022)));
  else if (f > 1028) W.envelopes = 9;
  if (S.id === 'terakhir') W.lamp = 0.88 + 0.12 * Math.sin(f * 0.7);
  if (S.id === 'buka') {
    const h = Math.sin(f * 127.1) * 43758.5453, r = h - Math.floor(h);
    W.lamp = f < 1186 ? (r < 0.16 ? 0.25 : 0.75 + 0.25 * r) : (r < 0.3 ? 0.12 : 0.55 + 0.45 * r);
  }
  return W;
};

// ---------- actors (2D cards) ----------
const blinkAt = (f, seed) => { const per = 38 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ground: 0, ...extra });
// hopping pocong: hop phase drives height + tilt; still=true for a standing beat
const pocong = (T, f, x, z, o = {}, extra = {}) => {
  const still = o.still;
  const ph = (f + (o.off || 0)) * 0.34;
  const hop = still ? 0.015 * Math.sin(f * 0.11) : Math.abs(Math.sin(ph)) * 0.4;
  const oo = { expr: o.expr || 'neutral', bag: o.bag || 'full', look: o.look || 0, blink: blinkAt(f, 7) ? 1 : 0 };
  return { key: 'pocong' + JSON.stringify(oo), draw: (p) => T.pocongFront(p, oo), x, y: hop, z, ground: 0,
    roll: still ? 0.012 * Math.sin(f * 0.11) : Math.sin(ph) * 0.07, ...extra };
};
const envelope = (T, name, pos, s, extra = {}) => ({
  key: 'env' + name, draw: (p) => T.envelopeCard(p, name), x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 4, ground: 0, ...extra,
});

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'night' || S.light === 'lampnight' || S.light === 'end' ? '#ccd6f4' : '#ffe8d0';
  switch (S.id) {
    case 'hook': {
      const x = lerp(-2.6, 0.6, smooth(ramp(f, 0, 140)));
      out.push(pocong(T, f, x, -0.5, { look: 0.35 }, { tint, order: 3 }));
      break;
    }
    case 'rule': {
      out.push(envelope(T, 'PAK DARMA', [-0.62, 0.72, 0.75], 0.88, { tint, roll: -0.04 + 0.02 * Math.sin(f * 0.09) }));
      out.push(pocong(T, f, 1.25, -1.35, { still: true, look: -0.55 }, { tint, order: 2 }));
      break;
    }
    case 'darma': {
      const arrive = smooth(ramp(f, 231, 272));
      const x = lerp(-3.4, -6, arrive), z = lerp(-1.6, -3.85, arrive);
      out.push(pocong(T, f, x, z, { still: f > 286, look: 0.2 }, { tint, order: 3 }));
      if (f > 278) {
        const t = smooth(ramp(f, 282, 314));
        out.push(envelope(T, 'PAK DARMA', [-6, lerp(0.55, 0.1, t), lerp(-4.15, -4.95, t)], 0.34, { tint, roll: -0.5 * t }));
      }
      break;
    }
    case 'pagi': {
      const bow = 14 + 3 * Math.sin(f * 0.05);
      out.push(R(T, 'wargaA', { seed: 31, expr: 'nervous', headTilt: q(bow, 1), L: 'belly', R: 'belly', blink: blinkAt(f, 31) }, [-15.6, 0, -2.6], { tint }));
      out.push(R(T, 'wargaB', { seed: 32, expr: 'neutral', headTilt: q(bow + 3, 1), L: 'belly', R: 'belly', blink: blinkAt(f, 32) }, [-14.5, 0, -3.4], { tint }));
      out.push(R(T, 'wargaC', { seed: 33, expr: 'nervous', headTilt: q(bow, 1), L: 'cheek', R: 'belly', blink: blinkAt(f, 33) }, [-16.7, 0, -3.6], { tint }));
      break;
    }
    case 'sari': {
      out.push(R(T, 'buSari', { seed: 41, expr: 'grin', L: 'up', R: 'belly', look: -0.3, blink: blinkAt(f, 41),
        bob: q(Math.abs(Math.sin(f * 0.16)) * 0.02, 3) }, [6.85, 0, -5.75], { tint, order: 2 }));
      const x = lerp(2.2, 4.35, smooth(ramp(f, 396, 496)));
      out.push(pocong(T, f, x, -2.75, { look: 0.5 }, { tint, order: 3 }));
      if (f > 468) out.push(envelope(T, 'BU SARI', [5.15, 1.18, -4.35], 0.3, { tint, roll: -0.12 }));
      break;
    }
    case 'tutup': {
      const x = lerp(9.6, 11.4, ramp(f, 502, 570));
      out.push(R(T, 'wargaC', { seed: 33, expr: 'neutral', headTilt: 12, step: q((f % 20) / 20), facing: 1, blink: blinkAt(f, 33) }, [x, 0, -1.4], { tint }));
      break;
    }
    case 'warga': {
      if (f < 648) {
        out.push(R(T, 'wargaA', { seed: 31, expr: 'shock', L: 'up', R: 'up', facing: -1, blink: 0 }, [-6.9, 0, -3.9], { tint }));
        out.push(R(T, 'wargaB', { seed: 32, expr: 'shock', L: 'cheek', R: 'cheek', facing: 1, blink: 0 }, [1.1, 0, -3.9], { tint }));
      }
      const x = lerp(-4.2, 2.4, smooth(ramp(f, 571, 678)));
      out.push(pocong(T, f, x, -0.65, { look: 0.3 }, { tint, order: 3 }));
      break;
    }
    case 'anak': {
      out.push(R(T, 'anak', { seed: 51, expr: 'shock', L: 'cheek', R: 'cheek', blink: 0 }, [1.62, 0.32, -4.92], { tint, s: 0.72, order: 2 }));
      const x = lerp(-5.4, -3.3, smooth(ramp(f, 682, 800)));
      out.push(pocong(T, f, x, -2.7, { look: 0.45 }, { tint, order: 2 }));
      const howl = f > 726 ? Math.min(1, (f - 726) / 22) : 0;
      out.push({ key: 'dog' + q(howl, 1), draw: (p) => T.dogFront(p, { howl: q(howl, 2), blink: blinkAt(f, 61) ? 1 : 0 }),
        x: -1.7, y: 0, z: 0.75, s: 0.78, ground: 0, tint, order: 3 });
      break;
    }
    case 'alamat': {
      let x = 12, z = -3.85, still = f > 838 && f < 912;
      if (f <= 838) { const t = smooth(ramp(f, 803, 838)); x = lerp(9.8, 12, t); z = lerp(-1.9, -3.85, t); }
      if (f >= 912) { const t = smooth(ramp(f, 912, 949)); x = lerp(12, 15.6, t); z = lerp(-3.85, -1.7, t); still = false; }
      const knock = [880, 895, 910].some((k) => f >= k && f < k + 6) ? 0.09 : 0;
      const a = pocong(T, f, x, z, { still, look: 0.15 }, { tint, order: 3 });
      a.roll += knock; a.y += knock * 0.4;
      out.push(a);
      if (f > 914) {
        const t = smooth(ramp(f, 916, 946));
        out.push(envelope(T, 'PAK RT', [12, lerp(0.5, 0.1, t), lerp(-4.2, -4.95, t)], 0.34, { tint, roll: -0.5 * t }));
      }
      break;
    }
    case 'sebulan': {
      const x = lerp(-10.5, 8.5, ramp(f, 950, 1028));
      out.push(pocong(T, f, x, -1.25, { look: 0.3 }, { tint, order: 3 }));
      break;
    }
    case 'terakhir': {
      out.push(pocong(T, f, 0, 1.5, { still: true, bag: 'one', expr: f > 1060 ? 'sad' : 'neutral', look: -0.2 }, { tint, order: 3 }));
      break;
    }
    case 'buka': {
      out.push(pocong(T, f, -1.3, 1.15, { still: true, bag: 'none', expr: f >= 1186 ? 'shock' : 'sad', look: 0.55 }, { tint, order: 2 }));
      const lift = smooth(ramp(f, 1116, 1150));
      out.push(envelope(T, 'POCONG', [0.18, lerp(0.45, 0.78, lift), 2.7], 0.95,
        { tint, roll: -0.03 + 0.015 * Math.sin(f * 0.13) + (f >= 1186 && f < 1200 ? 0.02 * Math.sin(f * 2.4) : 0) }));
      break;
    }
    case 'pulang': {
      const t = ramp(f, 1232, 1351);
      const x = lerp(20.8, 31.5, smooth(t)), z = lerp(-2.3, -0.7, t);
      const fade = f > 1308 ? lerp(1, 0.22, ramp(f, 1308, 1351)) : 1;
      out.push(pocong(T, f, x, z, { bag: 'none', expr: 'sad', look: 0.4 }, { tint, order: 3, alpha: q(fade, 2) }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ground: 0, ...extra });
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  // low mist drifting over the street all night
  if (S.light !== 'dawn' && S.light !== 'grey') {
    for (let i = 0; i < 4; i++) {
      const t = ((f * 0.004) + i / 4) % 1;
      const x = -16 + t * 34 + Math.sin(i * 2.7) * 2;
      out.push(FX('mist' + i, (p) => T.fxDust(p, 0.55, '#aebadd'), [x, 0.32, -2.6 + i * 1.15], 2.6, { alpha: 0.16, tint: '#aebadd' }));
    }
  }
  // landing puffs under the hopping pocong
  const hopShots = { hook: [-2.6, 0.6, -0.5], warga: [-4.2, 2.4, -0.65], sebulan: [-10.5, 8.5, -1.25] };
  if (hopShots[S.id]) {
    const [x0, x1, z] = hopShots[S.id];
    const x = lerp(x0, x1, smooth(ramp(f, S.a, S.b)));
    const land = Math.abs(Math.sin(f * 0.34)) < 0.22;
    if (land) out.push(FX('puff' + (f % 9), (p) => { p.g.translate(150, 760); T.fxPuff(p, 0.4); }, [x, 0.05, z], 0.5, { alpha: 0.7 }));
  }
  if (S.id === 'anak' && f > 748) { // howl notes
    const t = q(((f - 748) / 44) % 1, 2);
    out.push(FX('note' + t, (p) => T.fxNote(p, 1, '#dfe8ff'), [-2.15, 1.75 + t * 0.7, 0.75], 0.34, { alpha: 1 - t * 0.6 }));
  }
  if (S.id === 'alamat') { // knock rings on the door
    for (const k of [880, 895, 910]) if (f >= k && f < k + 14) {
      const t = q((f - k) / 14, 2);
      out.push(FX('ring' + t, (p) => T.fxRing(p, t), [12, 1.45, -4.85], 0.55, { alpha: 1 - t }));
    }
  }
  if (S.id === 'buka' && f >= 1186 && f < 1231) { // reveal burst behind the envelope
    const t = q(Math.min(1, (f - 1186) / 26), 2);
    out.push(FX('burst' + t, (p) => T.fxBurst(p, t, '#ffe9b0', 12, 60, 260), [0.18, 1.55, 2.55], 0.95, { alpha: 0.85 - t * 0.35, order: 3 }));
  }
  if (S.id === 'pagi') { // dawn birds over the mosque
    for (let i = 0; i < 3; i++) {
      const t = ((f - 322) * 0.006 + i / 3) % 1;
      out.push(FX('bird' + i, (p) => T.fxLeaf(p, '#2c3350'), [-30 + t * 22, 8.6 + Math.sin(t * 9 + i) * 0.7, -13], 0.16, { roll: q(Math.sin(f * 0.6 + i * 2) * 0.7, 2) }));
    }
  }
  return out;
};
