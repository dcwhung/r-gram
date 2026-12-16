/*
 * R Gram promo — 40 s, 1920 x 1080. One deterministic renderAt(t) drives every layer;
 * render.cjs calls it once per frame and screenshots the stage.
 * Beat grid: 120 BPM → cuts land on 0.5 s multiples so music can be laid on later.
 * Multi-device frames follow the "Device Simulator" artifact (iPhone / MacBook / Duo / HomeView).
 * Every shot plays a different album + track (plan.js, seeded random from album_* / ep_*); its accent drives the text colour.
 * Backgrounds alternate light (cream) and dark about half and half.
 */
'use strict';

// ---------- constants ----------
const W = 1920;
const H = 1080;
const DURATION = 40;
const CLIP_FPS = 60;
const { shots: SHOT, clips: CLIP } = window.PLAN; // album / track per shot; frame counts + markers per clip
const MARK = (clip, name) => CLIP[clip].mark[name];

// scene windows (seconds)
// shot lengths (seconds), in order; scene windows below are built from them
// v12: shots 8 ↔ 9 swapped (MV, then ♥), still 40 s. v11: 40 s. Shot 11 holds the full line-up ~1 s (3.4 s); the other 2 s come evenly off shots 3–10 and 12; shots 2 + 13 unchanged
const TRIM = 2 / 9;
const SHOT_LEN = [
  ['logo', 2.5],
  ['stack', 3.4 - TRIM],
  ['dial', 3.9 - TRIM],
  ['needle', 3.4 - TRIM],
  ['arc', 3.4 - TRIM],
  ['booklet', 3.4 - TRIM],
  ['mv', 3.4 - TRIM], // v12: tap 觀看 MV, the TV rises, the video plays
  ['fav', 3.4 - TRIM], // v12: after the MV, same phone
  ['duo', 5.4 - TRIM], // Duo postures: Closed → Open → Portrait → Stand
  ['multi', 3.9], // v23: line-up +0.5 s
  ['cta', 3.4 - TRIM], // v23: −0.5 s
  ['end', 2.5],
];
const T = {};
SHOT_LEN.reduce((at, [key, len]) => { T[key] = [at, at + len]; return at + len; }, 0);
const WIPE_LEAD = 0.3; // a diagonal wipe starts this long before its scene
const WIPE_LEN = 0.45;
const WIPE_SLANT = 420; // px the wipe edge leans over the frame height
const TEXT_STAGGER = 0.06;
const LETTER_STAGGER = 0.045;
const RISE_PX = 46;
const RISE_DUR = 0.5;

// ---------- math + easing ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const easeOutCubic = (p) => 1 - Math.pow(1 - p, 3);
const easeInOutCubic = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const easeOutExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
const BACK_S = 1.5;
const easeOutBack = (p) => 1 + (BACK_S + 1) * Math.pow(p - 1, 3) + BACK_S * Math.pow(p - 1, 2);
const mix = (c1, c2, p) => `rgb(${c1.map((v, i) => Math.round(lerp(v, c2[i], p))).join(',')})`;
const GREY = [70, 70, 74];
const ACCENT = [108, 200, 164]; // brand green (intro / logo / CTA), not tied to an album
const CREAM = [239, 233, 223];
const INK = '#111214';
const INK_SUB = 'rgba(17, 18, 20, 0.62)';
const MIN_LUM_ON_DARK = 0.2; // album colours darker than this get lifted toward white on black
const MIN_CONTRAST_ON_LIGHT = 4.5; // ...and pushed toward black on cream until they read
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const mixRgb = (a, b, p) => a.map((v, i) => Math.round(lerp(v, b[i], p)));
const MIN_ALBUM_SATURATION = 0.15; // greyer than this (e.g. FRANK, Apollo 18) → brand green instead
const L_STEP = 0.02;
function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const sat = d / (1 - Math.abs(2 * l - 1));
  const hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, sat, l];
}
function hslRgb([h, sat, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round((v + m) * 255));
}
const readable = (c, bg) => (bg === 'dark' ? lum(c) >= MIN_LUM_ON_DARK : (lum(CREAM) + 0.05) / (lum(c) + 0.05) >= MIN_CONTRAST_ON_LIGHT);
/** a colour made readable on the background by moving lightness only (hue and saturation kept) */
function readableInk(rgb, bg) {
  let [h, sat, l] = rgbHsl(rgb);
  for (let c = rgb; l >= 0 && l <= 1; l += bg === 'dark' ? L_STEP : -L_STEP) {
    c = hslRgb([h, sat, l]);
    if (readable(c, bg)) return `rgb(${c.join(',')})`;
  }
  return bg === 'dark' ? '#fff' : INK;
}
/** album accent for a shot; grey albums use the brand green so every accent stays on-brand */
function albumInk(shotKey, bg) {
  const base = hexRgb(SHOT[shotKey].accent);
  return readableInk(rgbHsl(base)[1] < MIN_ALBUM_SATURATION ? ACCENT : base, bg);
}
/** raw album colour for big fills (bands); grey albums → brand green */
const albumFill = (shotKey) => { const base = hexRgb(SHOT[shotKey].accent); return `rgb(${(rgbHsl(base)[1] < MIN_ALBUM_SATURATION ? ACCENT : base).join(',')})`; };
const brandInk = (bg) => readableInk(ACCENT, bg);
/** "ALBUM · Track" caption for a shot */
const nowPlaying = (shotKey) => `${SHOT[shotKey].album} · ${SHOT[shotKey].track}`;

// ---------- DOM helpers ----------
const stage = document.getElementById('stage');
function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  (parent || stage).appendChild(e);
  return e;
}
function layer(id) { const l = el('div', 'layer', stage); if (id) l.id = id; return l; }
/** letters (byWord = false) or words; word mode keeps inline markup (<b>, <span style>) */
function splitSpans(node, text, byWord) {
  if (!byWord) {
    node.innerHTML = '';
    return [...text].map((ch) => { const s = el('span', '', node); s.innerHTML = ch === ' ' ? '&nbsp;' : ch; return s; });
  }
  const tmp = document.createElement('div'); tmp.innerHTML = text; node.innerHTML = '';
  const spans = [];
  const walk = (src, wrap) => src.childNodes.forEach((n) => {
    if (n.nodeName === 'BR') { node.appendChild(document.createElement('br')); return; } // v26: keep forced line breaks
    if (n.nodeType !== 3) { walk(n, n); return; }
    n.textContent.split(/(\s+)/).forEach((w) => {
      if (!w) return;
      if (/^\s+$/.test(w)) { node.appendChild(document.createTextNode(' ')); return; }
      const s = el('span', '', node);
      if (wrap) { const c = wrap.cloneNode(false); c.textContent = w; s.appendChild(c); } else s.textContent = w;
      spans.push(s);
    });
  });
  walk(tmp, null);
  return spans;
}
/** place an element so its centre sits at (x, y), with 3D pose */
function pose(e, { x, y, w, h, rx = 0, ry = 0, rz = 0, s = 1, z = 0, o = 1 }) {
  e.style.transform = `translate3d(${x - w / 2}px, ${y - h / 2}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`;
  e.style.opacity = o;
}
function diagReveal(node, p, dir = 'ltr') {
  if (p >= 1) { node.style.clipPath = 'none'; return; }
  const edge = lerp(-WIPE_SLANT, W + WIPE_SLANT, p);
  node.style.clipPath = dir === 'ltr'
    ? `polygon(0 0, ${edge + WIPE_SLANT}px 0, ${edge}px ${H}px, 0 ${H}px)`
    : `polygon(${W}px 0, ${W - edge}px 0, ${W - edge - WIPE_SLANT}px ${H}px, ${W}px ${H}px)`;
}
/** rise-in for a list of spans starting at t0 */
function riseIn(spans, t, t0, stagger = TEXT_STAGGER) {
  spans.forEach((s, i) => {
    const p = easeOutCubic(prog(t, t0 + i * stagger, t0 + i * stagger + RISE_DUR));
    s.style.transform = `translateY(${(1 - p) * RISE_PX}px)`;
    s.style.opacity = p;
  });
}

// ---------- screens (recorded app frames) ----------
const pending = [];
function setFrame(img, clip, src) {
  const idx = clamp(Math.round(src * CLIP_FPS) + 1, 1, CLIP[clip].frames);
  showImage(img, `frames/${clip}/${String(idx).padStart(5, '0')}.jpg`);
}
function setStill(img, name) { showImage(img, `stills/${name}.jpg`); }
function showImage(img, url) {
  if (img.dataset.src !== url) { img.dataset.src = url; img.src = url; pending.push(img.decode().catch(() => {})); }
}
function screenImg(screen) { return el('img', '', screen); }

// ---------- device factories ----------
// Geometry follows the Device Simulator artifact: iPhone slab (bezel 12, radius 58), MacBook (bezel 16,
// base overhang 90 x 30), Duo flat (2 panels 450 x 636, outer radius 80, inner screen 876 x 612 radius 68),
// HomeView picture (1254 x 1254 image, screen rect 239,178 776 x 768 radius 96, 544 x 544 viewport).
// Screen sizes stay at the recorded viewports (phone 390 x 844, laptop 1440 x 900).
// visH = height of the visible body (labels sit under it); dy = visible centre minus box centre.
const PHONE = { screenW: 390, screenH: 844, bezel: 12, radius: 58, depth: 46, layerStep: 1 }; // 8.25 mm on a 71.5 mm body
const MAC = { screenW: 1440, screenH: 900, bezel: 16, overhang: 90, baseH: 30 };
const FOLD_DEPTH = 30; // 4.8 mm a panel on a 72 mm panel
const DUO = { panelW: 450, panelH: 636, bezel: 12, innerW: 876, innerH: 612 };
const HV = { image: 1254, screen: { left: 239, top: 178, width: 776, height: 768 }, viewport: 544, visTop: 106, visBottom: 1138 };
const DEV = {
  phone: { w: PHONE.screenW + PHONE.bezel * 2, h: PHONE.screenH + PHONE.bezel * 2 },
  laptop: { w: MAC.screenW + MAC.bezel * 2 + MAC.overhang * 2, h: MAC.screenH + MAC.bezel * 2 + MAC.baseH },
  duo: { w: DUO.panelW * 2, h: DUO.panelH },
  homeview: { w: HV.image, h: HV.image, visH: HV.visBottom - HV.visTop, dy: (HV.visTop + HV.visBottom) / 2 - HV.image / 2 },
};
// side buttons on the phone edge: [side, top px, length px]
const PHONE_BUTTONS = [['left', 170, 36], ['left', 240, 70], ['left', 330, 70], ['right', 270, 110]];
const BUTTON_PROUD = 2; // px a button stands off the frame
const BUTTON_STEP = 0.5; // px between a button's stacked layers
const BUTTON_FACE = 0.42; // button height as a share of the frame depth
const ANTENNA = { w: 4, sides: [118, 750], ends: [92, 322] }; // band width; side y / top-bottom x positions (px)
const CHAMFER = 0.05; // dark chamfer step as a share of the depth, front and back
const CHAMFER_SHADE = 0.62; // keeps the body visible on black
const CHAMFER_INSET = 1.5;
const WALL_BASE = 0.5; // wall brightness at the chamfers …
const WALL_SPEC = 0.6; // … rising to a specular band mid-wall
const FRAME_RGB = { phone: [188, 190, 194], duo: [206, 209, 213] }; // natural titanium / Duo aluminium
const SPEAKER = { holes: 6, gap: 9, d: 5, offset: 70 }; // bottom-edge grille, each side of the port
const PORT = { w: 36, h: 11 };
const CAST = { scale: 0.9, dy: 60 };
const ANTENNA_INSET = 3; // antenna bands stop short of the glass so they never cross the front
/** edge-layer fill at depth fraction f (0 = front, 1 = back): bright polished chamfers, brushed flat band, lit from the upper left */
function edgeShade(f, rgb = FRAME_RGB.phone) {
  const lip = f < CHAMFER || f > 1 - CHAMFER;
  const l = lip ? CHAMFER_SHADE : WALL_BASE + WALL_SPEC * Math.pow(Math.sin(Math.PI * f), 3);
  const c = (k) => `rgb(${rgb.map((v) => Math.min(255, Math.round(v * l * k))).join(',')})`;
  return `linear-gradient(118deg, ${c(1.12)} 0%, ${c(0.92)} 30%, ${c(0.66)} 62%, ${c(0.9)} 100%)`;
}
/** flat strip standing out of the frame wall (button, antenna band, port), turned to face sideways */
function edgeStrip(parent, cls, { x, y, w, h, z, turn }) {
  const e = el('div', cls, parent);
  box(e, x - w / 2, y - h / 2, w, h);
  e.style.transform = `translateZ(${z}px) ${turn}`;
  return e;
}
/** stacked edge layers (body thickness) behind a front face of the given radius */
function frameLayers(parent, { w, h, radius, depth, step, rgb, cls = 'ph-layer' }) {
  const n = Math.round(depth / step);
  const shadow = el('div', 'dev-cast', parent); // soft cast shadow, its own flat element behind the body
  box(shadow, w * (1 - CAST.scale) / 2, h * (1 - CAST.scale) / 2 + CAST.dy, w * CAST.scale, h * CAST.scale);
  shadow.style.borderRadius = radius; shadow.style.transform = `translateZ(${-depth - 2}px)`;
  for (let i = n; i >= 1; i--) {
    const e = el('div', cls, parent);
    const f = i / n;
    const inset = f < CHAMFER || f > 1 - CHAMFER ? CHAMFER_INSET : 0; // chamfer steps sit inside the silhouette (no aliased dashes)
    box(e, inset, inset, w - 2 * inset, h - 2 * inset); e.style.borderRadius = radius;
    if (i === 1) e.classList.add('ph-layer--front');
    e.style.background = edgeShade(i / n, rgb);
    e.style.transform = `translateZ(${-i * step}px)`;
  }
}
/** solid side buttons: a few layers stepping out of the wall */
function phoneButtons(root, w) {
  const bw = PHONE.depth * BUTTON_FACE;
  PHONE_BUTTONS.forEach(([side, top, len]) => {
    for (let k = 0; k <= BUTTON_PROUD; k += BUTTON_STEP) {
      const x = side === 'left' ? -k : w + k;
      const b = edgeStrip(root, 'ph-btn', { x, y: top + len / 2, w: bw, h: len, z: -PHONE.depth / 2, turn: 'rotateY(90deg)' });
      if (k < BUTTON_PROUD) b.classList.add('ph-btn--body');
    }
  });
}
/** plastic antenna bands across the frame + USB-C port and speaker grille on the bottom wall */
function phoneDetails(root, w, h) {
  const z = -PHONE.depth / 2;
  ANTENNA.sides.forEach((y) => [-0.2, w + 0.2].forEach((x) => edgeStrip(root, 'ph-ant', { x, y, w: PHONE.depth - 2 * ANTENNA_INSET, h: ANTENNA.w, z, turn: 'rotateY(90deg)' })));
  ANTENNA.ends.forEach((x) => [-0.2, h + 0.2].forEach((y) => edgeStrip(root, 'ph-ant', { x, y, w: ANTENNA.w, h: PHONE.depth - 2 * ANTENNA_INSET, z, turn: 'rotateX(90deg)' })));
  edgeStrip(root, 'ph-port', { x: w / 2, y: h + 0.4, w: PORT.w, h: PORT.h, z, turn: 'rotateX(90deg)' });
  [-1, 1].forEach((dir) => {
    for (let i = 0; i < SPEAKER.holes; i++) {
      const x = w / 2 + dir * (SPEAKER.offset + i * SPEAKER.gap);
      edgeStrip(root, 'ph-hole', { x, y: h + 0.4, w: SPEAKER.d, h: SPEAKER.d, z, turn: 'rotateX(90deg)' });
    }
  });
}
/** phone with real thickness: titanium frame with chamfers, antenna bands, buttons, port, glass front with a sheen */
function makePhone(parent) {
  const { w, h } = DEV.phone;
  const root = el('div', 'abs phone3d', parent);
  root.style.width = `${w}px`; root.style.height = `${h}px`;
  frameLayers(root, { w, h, radius: `${PHONE.radius}px`, depth: PHONE.depth, step: PHONE.layerStep, rgb: FRAME_RGB.phone });
  phoneButtons(root, w);
  phoneDetails(root, w, h);
  const front = el('div', 'phone', root);
  front.style.transform = 'translateZ(1px)'; // glass stands clear of the top wall layer (no z-fighting)
  front.style.borderRadius = `${PHONE.radius - 1}px`; front.style.padding = `${PHONE.bezel}px`;
  const screen = el('div', 'screen', front);
  screen.style.borderRadius = `${PHONE.radius - PHONE.bezel}px`;
  el('div', 'lens', el('div', 'pill', screen));
  const img = screenImg(screen);
  el('div', 'glass', screen); // sheen + edge falloff over the picture
  return { root, img, ...DEV.phone };
}
function makeLaptop(parent) {
  const root = el('div', 'abs mb', parent);
  root.style.width = `${DEV.laptop.w}px`; root.style.height = `${DEV.laptop.h}px`;
  const lid = el('div', 'mb-lid', root);
  lid.style.left = `${MAC.overhang}px`; lid.style.width = `${MAC.screenW + MAC.bezel * 2}px`; lid.style.height = `${MAC.screenH + MAC.bezel * 2}px`;
  const screen = el('div', 'mb-screen', lid);
  screen.style.left = screen.style.top = `${MAC.bezel}px`; screen.style.width = `${MAC.screenW}px`; screen.style.height = `${MAC.screenH}px`;
  const base = el('div', 'mb-base', root);
  base.style.top = `${MAC.screenH + MAC.bezel * 2}px`; base.style.width = `${DEV.laptop.w}px`; base.style.height = `${MAC.baseH}px`;
  return { root, img: screenImg(screen), ...DEV.laptop };
}
function makeDuo(parent) {
  const root = el('div', 'abs duo', parent);
  root.style.width = `${DEV.duo.w}px`; root.style.height = `${DEV.duo.h}px`;
  [0, 1].forEach((i) => { // each panel's metal wall
    const wall = el('div', 'fold', root); wall.style.left = `${i * DUO.panelW}px`;
    frameLayers(wall, { w: DUO.panelW, h: DUO.panelH, radius: i ? '4px 80px 80px 4px' : '80px 4px 4px 80px', depth: FOLD_DEPTH, step: 1, rgb: FRAME_RGB.duo });
  });
  ['left', 'right'].forEach((side, i) => {
    const face = el('div', `duo-face duo-face--${side}`, root);
    face.style.left = `${i * DUO.panelW}px`; face.style.width = `${DUO.panelW}px`; face.style.height = `${DUO.panelH}px`;
  });
  el('div', 'duo-hinge', root); // chrome seam between the panels: drawn under the glass, so it shows only in the bezel
  const crop = el('div', 'duo-screen', root);
  crop.style.left = crop.style.top = `${DUO.bezel}px`; crop.style.width = `${DUO.innerW}px`; crop.style.height = `${DUO.innerH}px`;
  return { root, img: screenImg(crop), ...DEV.duo };
}
function makeHomeview(parent) {
  const root = el('div', 'abs hv', parent);
  root.style.width = root.style.height = `${HV.image}px`;
  const pic = el('img', 'hv-pic', root); pic.src = 'assets/devices/hv-stand.png';
  const screen = el('div', 'hv-screen', root);
  const r = HV.screen;
  screen.style.left = `${r.left}px`; screen.style.top = `${r.top}px`; screen.style.width = `${r.width}px`; screen.style.height = `${r.height}px`;
  const img = screenImg(screen);
  img.style.width = img.style.height = `${HV.viewport}px`;
  img.style.transform = `scale(${r.width / HV.viewport}, ${r.height / HV.viewport})`;
  return { root, img, ...DEV.homeview };
}

// ---------- Duo foldable (rebuilt from the Device Simulator's makeFoldable) ----------
// right panel stays put; the left panel hangs on a hinge (rotateY). Inner screen spans both panels when flat,
// outer screen is on the left panel's back. A "turned" posture swaps the viewport and counter-rotates it.
const FOLD = { panelW: 450, panelH: 636, bezel: 12, depth: FOLD_DEPTH, hingeGap: 6, layerStep: 1, innerLift: 1, inner: { w: 876, h: 612 }, outer: { w: 426, h: 612 } };
const PIVOT_Z = (FOLD.depth + FOLD.hingeGap) / 2;
const QUARTER = 90;
const HINGE_CLOSED = 180;
const HINGE_STANDING = 129.6;
const DUO_POSE = {
  // camRx / camRy: camera turns to the side for Stand so the tent shape reads
  closed: { hinge: HINGE_CLOSED, rx: 0, rz: 0, x: -FOLD.panelW / 2, y: 0, camRx: 10, camRy: -18 },
  open: { hinge: 0, rx: 0, rz: 0, x: 0, y: 0, camRx: 12, camRy: -16 },
  stand: { hinge: HINGE_STANDING, rx: HINGE_STANDING - HINGE_CLOSED, rz: QUARTER, x: 0, y: -FOLD.panelW / 2, camRx: -8, camRy: -35 },
  portrait: { hinge: 0, rx: 0, rz: QUARTER, x: 0, y: 0, camRx: 10, camRy: -16 },
};
// posture timeline inside the Duo scene (seconds from its start): each step moves in over [from, from + MOVE]
const DUO_MOVE = 0.45;
const DUO_STEPS = [ // seconds from the Duo scene start; content per posture (inner / outer screen clip)
  { label: 'Closed', key: 'closed', from: -1, turned: false, inner: 'duoOpen', outer: 'duoClosed', shot: 'duoClosed' },
  { label: 'Open', key: 'open', from: 0.8, turned: false, inner: 'duoOpen', outer: 'duoClosed', shot: 'duoOpen' },
  { label: 'Portrait', key: 'portrait', from: 2.1, turned: true, inner: 'duoPort', outer: 'duoStand', shot: 'duoPort' },
  { label: 'Stand', key: 'stand', from: 3.4, turned: true, inner: 'duoPort', outer: 'duoStand', shot: 'duoStand' },
  { label: null, key: 'portrait', from: T.multi[0] - T.duo[0], turned: true, inner: 'duoPortB', outer: 'duoStand', shot: 'duoStand' }, // back to Portrait in shot 11
];
const DUO_SCALE = 0.92;
const SHADOW_FOOTPRINT = 0.8;
const SHADOW_H = 60;
const SHADOW_DROP = -6; // shadow core sits just under the feet
const CONTACT_H = 6;
const SPINE_INSET = 6;
function duoPoseAt(lt) {
  let i = 0;
  while (i + 1 < DUO_STEPS.length && lt >= DUO_STEPS[i + 1].from) i++;
  const step = DUO_STEPS[i];
  const prev = DUO_STEPS[Math.max(i - 1, 0)];
  const raw = i === 0 ? 1 : prog(lt, step.from, step.from + DUO_MOVE);
  const p = easeInOutCubic(raw);
  const pose = Object.fromEntries(Object.keys(DUO_POSE[step.key]).map((k) => [k, lerp(DUO_POSE[prev.key][k], DUO_POSE[step.key][k], p)]));
  const settled = raw >= 0.5 ? step : prev; // content + chip switch at the midpoint of the move
  return { pose, step: settled, prev, cur: step, raw };
}
function box(e, left, top, w, h) { Object.assign(e.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` }); }
function turnable(vp, size, turned) {
  const b = turned ? { w: size.h, h: size.w } : size;
  box(vp, (size.w - b.w) / 2, (size.h - b.h) / 2, b.w, b.h);
  vp.style.transform = turned ? `rotate(${-QUARTER}deg)` : 'none';
}
// right panel's outer wall: fingerprint power key + volume rocker; USB-C on the bottom wall; camera on the back
const DUO_KEYS = [[-150, 64], [-40, 110]]; // [centre y from panel middle, length] (px)
const DUO_CAM = { x: 60, y: 60, w: 54, h: 54 };
function duoDetails(group) {
  const bw = FOLD.depth * BUTTON_FACE;
  DUO_KEYS.forEach(([y, len]) => {
    for (let k = 0; k <= BUTTON_PROUD; k += BUTTON_STEP) {
      const b = edgeStrip(group, 'ph-btn', { x: FOLD.panelW + k, y, w: bw, h: len, z: 0, turn: 'rotateY(90deg)' });
      if (k < BUTTON_PROUD) b.classList.add('ph-btn--body');
    }
  });
  edgeStrip(group, 'ph-port', { x: FOLD.panelW / 2, y: FOLD.panelH / 2 + 0.4, w: PORT.w, h: PORT.h * 0.8, z: 0, turn: 'rotateX(90deg)' });
  const cam = el('div', 'duo-cam', group); // right panel's back, top corner by the outer edge
  box(cam, FOLD.panelW - DUO_CAM.x - DUO_CAM.w, -FOLD.panelH / 2 + DUO_CAM.y, DUO_CAM.w, DUO_CAM.h);
  cam.style.transform = `translateZ(${-FOLD.depth / 2 - 1.5}px) rotateY(180deg)`;
  el('div', 'lens', cam);
}
function makeFoldable(parent) {
  const pivot = el('div', 'fold', parent);
  const phone = el('div', 'fold', pivot);
  const right = el('div', 'fold', phone);
  const hinge = el('div', 'fold', phone);
  const left = el('div', 'fold', hinge);
  left.style.transform = `translateZ(${-PIVOT_Z}px)`;
  const shadow = el('div', 'fold-shadow', parent);
  const contact = el('div', 'fold-contact', parent); // tight contact shadow at the feet
  // metal side wall: stacked layers through the panel depth, before the faces
  const LAYERS = Math.round(FOLD.depth / FOLD.layerStep);
  [[right, 0], [left, -FOLD.panelW]].forEach(([group, x], gi) => {
    for (let k = 1; k < LAYERS; k++) {
      const layerEl = el('div', `fedge fedge--${gi ? 'l' : 'r'}`, group);
      box(layerEl, x, -FOLD.panelH / 2, FOLD.panelW, FOLD.panelH);
      layerEl.style.background = edgeShade(k / LAYERS, FRAME_RGB.duo);
      layerEl.style.transform = `translateZ(${FOLD.depth / 2 - k * FOLD.layerStep}px)`;
    }
  });
  const back = `translateZ(${-FOLD.depth / 2}px) rotateY(180deg)`;
  const spine = el('div', 'fspine', phone); // hinge barrel: closes the gap at the fold
  const faces = [];
  const face = (group, x, cls, transform) => {
    const f = el('div', `fface ${cls}`, group);
    box(f, x, -FOLD.panelH / 2, FOLD.panelW, FOLD.panelH); f.style.transform = transform; faces.push(f); return f;
  };
  const front = (lift = 0) => `translateZ(${FOLD.depth / 2 + lift}px)`;
  const rf = face(right, 0, 'fface--rf', front());
  face(right, 0, 'fface--rb', back);
  const lf = face(left, -FOLD.panelW, 'fface--lf', front(FOLD.innerLift));
  const lb = face(left, -FOLD.panelW, 'fface--lb', back);
  const viewport = (crop) => { const vp = el('div', 'fvp', crop); return { vp, img: el('img', '', vp) }; };
  const cropInner = el('div', 'fcrop fcrop--inner', lf); box(cropInner, FOLD.bezel, FOLD.bezel, FOLD.inner.w, FOLD.inner.h);
  const cropGhost = el('div', 'fcrop fcrop--ghost', rf); box(cropGhost, 0, FOLD.bezel, FOLD.inner.w / 2, FOLD.inner.h);
  const shift = el('div', 'fcrop', cropGhost); box(shift, -FOLD.inner.w / 2, 0, FOLD.inner.w, FOLD.inner.h); shift.style.overflow = 'visible';
  duoDetails(right);
  const cropOuter = el('div', 'fcrop fcrop--outer', lb); box(cropOuter, FOLD.bezel, FOLD.bezel, FOLD.outer.w, FOLD.outer.h);
  const inner = viewport(cropInner);
  const ghost = viewport(shift);
  const outer = viewport(cropOuter);
  return {
    place(x, y, s, v) {
      pivot.style.transform = `translate(${x}px, ${y}px) rotateX(${v.camRx}deg) rotateY(${v.camRy}deg) scale(${s})`;
    },
    /** contact shadow under the lowest projected point, as wide as the footprint */
    ground() {
      const r = faces.map((f) => f.getBoundingClientRect());
      const left = Math.min(...r.map((b) => b.left)), right = Math.max(...r.map((b) => b.right)), bottom = Math.max(...r.map((b) => b.bottom));
      const w = (right - left) * SHADOW_FOOTPRINT;
      Object.assign(shadow.style, { width: `${w}px`, transform: `translate(${(left + right) / 2 - w / 2}px, ${bottom - SHADOW_H / 2 + SHADOW_DROP}px)` });
      Object.assign(contact.style, { width: `${w * 1.05}px`, transform: `translate(${(left + right) / 2 - w * 0.525}px, ${bottom - CONTACT_H / 2 - 2}px)` });
    },
    draw(v) {
      phone.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) rotateX(${v.rx}deg) rotateZ(${v.rz}deg)`;
      hinge.style.transform = `translateZ(${PIVOT_Z}px) rotateY(${v.hinge}deg)`;
      const inset = (FOLD.inner.w / 2) * Math.min(1, v.hinge / QUARTER);
      cropInner.style.clipPath = inset > 1 ? `inset(0px ${inset}px 0px 0px)` : 'none';
      const folded = v.hinge > QUARTER; // outer screen in use; the inner screen is off: dark glass with a sheen, not a flat hole
      cropOuter.style.opacity = folded ? 1 : 0; rf.classList.toggle('fface--off', folded);
      cropGhost.style.visibility = v.hinge > QUARTER ? 'hidden' : 'visible'; // far panel shows its glass, not a second screen
      const fold = v.hinge / HINGE_CLOSED; // spine spans the panel's depth plus however far the left panel has swung over
      const span = FOLD.depth + 2 * PIVOT_Z * fold;
      Object.assign(spine.style, { left: `${-span / 2}px`, top: `${-FOLD.panelH / 2 + SPINE_INSET}px`, width: `${span}px`, height: `${FOLD.panelH - 2 * SPINE_INSET}px`,
        transform: `translateZ(${-FOLD.depth / 2 + span / 2}px) rotateY(90deg)`, opacity: v.hinge > 1 ? 1 : 0 });
    },
    /** content follows the posture step: its own inner + outer clip */
    show(step, src) {
      [inner, ghost].forEach((v) => { turnable(v.vp, FOLD.inner, step.turned); setFrame(v.img, step.inner, src); });
      turnable(outer.vp, FOLD.outer, step.turned); setFrame(outer.img, step.outer, src);
    },
    /** lowest projected point of the device (screen px) */
    bottom() { return Math.max(...faces.map((f) => f.getBoundingClientRect().bottom)); },
  };
}

// ---------- text blocks ----------
const CAPTION_PX = 30;
function textBlock(parent, { x, y, head, sub, cap, capColor, headSize, subSize, color = '#fff', subColor = 'rgba(255,255,255,0.8)', rz = 0, align = 'left' }) {
  const box = el('div', 'abs', parent);
  box.style.left = `${x}px`; box.style.top = `${y}px`;
  box.style.transform = `rotate(${rz}deg)`; box.style.transformOrigin = '0 0'; box.style.textAlign = align;
  const h = el('div', 'headline', box); h.style.fontSize = `${headSize}px`; h.style.color = color;
  const hs = splitSpans(h, head, true);
  let ss = [];
  if (sub) {
    const s = el('div', 'sub', box); s.style.fontSize = `${subSize}px`; s.style.color = subColor; s.style.marginTop = `${subSize * 0.45}px`;
    ss = splitSpans(s, sub, true);
  }
  let cs = [];
  if (cap) { // album · track this shot is playing
    const c = el('div', 'caption', box); c.style.fontSize = `${CAPTION_PX}px`; c.style.color = capColor; c.style.marginTop = `${CAPTION_PX * 1.1}px`;
    cs = [el('span', '', c)]; cs[0].textContent = cap;
  }
  return { box, head: hs, sub: ss, spans: [...hs, ...ss, ...cs] };
}

// ---------- logo lockup: icon pops, slides left, wordmark letters fade in once the icon has cleared ----------
const LETTER_FROM = 0.45; // slide progress at which the first letter starts (last letter ends at 1.0)
const LETTER_STEP = 0.06;
const LETTER_LEN = 0.25;
const LETTER_SHIFT = 50;
/** where the glyph ink of `text` is centred, measured from the top of `word`'s line box (needs fonts loaded) */
function inkCentreOffset(word, marker, text) {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = getComputedStyle(word).font;
  const m = ctx.measureText(text);
  const baseline = marker.getBoundingClientRect().top - word.getBoundingClientRect().top;
  return baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
}
function logoLockup(root, iconPx, wordPx) {
  const WORD = 'R Gram';
  const mask = el('div', 'abs', root);
  const word = el('div', 'wordmark', mask); word.style.fontSize = `${wordPx}px`; word.style.lineHeight = '1.15';
  const letters = splitSpans(word, WORD);
  const marker = el('span', 'baseline-marker', word); // zero-size, sits on the baseline
  const icon = el('img', 'abs icon', root); icon.src = 'assets/icon-512.png'; icon.style.width = icon.style.height = `${iconPx}px`;
  const GAP = iconPx * 0.2;
  let inkMid = null; // measured on first use (fonts are loaded by then)
  return (pop, slide, exit, yOffset = 0, iconSlides = true) => {
    if (inkMid === null) inkMid = inkCentreOffset(word, marker, WORD);
    const ww = word.offsetWidth;
    const finalIconX = (W - (iconPx + GAP + ww)) / 2;
    const iconX = iconSlides ? lerp((W - iconPx) / 2, finalIconX, easeInOutCubic(slide)) : finalIconX;
    const cy = H / 2 + yOffset;
    icon.style.transform = `translate(${iconX}px, ${cy - iconPx / 2}px) scale(${easeOutBack(pop)}) rotate(${(1 - easeOutCubic(pop)) * -25}deg)`;
    icon.style.opacity = clamp(pop * 3);
    // wordmark: glyph ink centred on the icon's centre line (not the line box)
    mask.style.left = `${finalIconX + iconPx + GAP}px`; mask.style.top = `${cy - inkMid}px`;
    letters.forEach((s, i) => {
      const a = LETTER_FROM + i * LETTER_STEP;
      const p = easeOutCubic(prog(slide, a, a + LETTER_LEN));
      s.style.transform = `translateX(${(1 - p) * -LETTER_SHIFT}px)`; s.style.opacity = p;
    });
    root.style.opacity = 1 - exit;
    root.style.transform = `scale(${1 - exit * 0.08})`;
  };
}

