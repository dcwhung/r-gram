// =====================================================================
// scenes
// =====================================================================
const scenes = [];
const SCENE_TAIL = WIPE_LEN - WIPE_LEAD + 0.05; // keep a scene up until the next wipe has covered it
const BG = { light: 'bg-light', dark: 'bg-dark', glow: 'bg-glow' };
const BUG_MARGIN = 56;
/** a scene: own background; `wipe` = 'ltr' | 'rtl' diagonal wipe starting WIPE_LEAD early, or false for a hard cut on the beat */
function scene(name, from, to, { bg, wipe = 'ltr', bug = false }, build) {
  const root = layer(`sc-${name}`);
  el('div', `layer ${BG[bg]}`, root);
  const update = build(root);
  if (bug) { // small brand mark on feature shots
    const b = el('div', 'abs bug', root); b.style.left = `${BUG_MARGIN}px`; b.style.bottom = `${BUG_MARGIN - 10}px`;
    el('img', '', b).src = 'assets/icon-512.png';
    const w = el('span', '', b); w.textContent = 'R Gram'; w.style.color = bg === 'light' ? 'rgba(17, 18, 20, 0.72)' : 'rgba(239, 233, 223, 0.72)';
  }
  scenes.push({ name, root, update, wipe, show: wipe ? from - WIPE_LEAD : from, hide: to + SCENE_TAIL });
  return scenes[scenes.length - 1];
}
const sceneWipe = (name) => scenes.find((s) => s.name === name);
/** complement of diagReveal: what the incoming wipe has not covered yet */
function diagHide(node, p, dir = 'ltr') {
  if (p <= 0) { node.style.clipPath = 'none'; return; }
  const edge = lerp(-WIPE_SLANT, W + WIPE_SLANT, p);
  const far = W + 2 * WIPE_SLANT;
  node.style.clipPath = dir === 'ltr'
    ? `polygon(${edge + WIPE_SLANT}px 0, ${far}px 0, ${far}px ${H}px, ${edge}px ${H}px)`
    : `polygon(${-far}px 0, ${W - edge}px 0, ${W - edge - WIPE_SLANT}px ${H}px, ${-far}px ${H}px)`;
}
/** coloured accent word inside a headline */
const acc = (text, color) => `<span class="acc" style="color:${color}">${text}</span>`;
/** a feature shot's text block (main tagline = the action, sub = what it does) */
// v27: one size for every tagline (headline + sub), every shot; one line each, never wrapped
const TAG = { head: 96, sub: 46 };
function featureText(root, { x, y, head, sub, bg }) {
  const headSize = TAG.head, subSize = TAG.sub;
  const light = bg === 'light';
  const tb = textBlock(root, { x, y, head, sub, headSize, subSize, color: light ? INK : '#fff', subColor: light ? INK_SUB : 'rgba(255,255,255,0.8)' });
  tb.box.querySelectorAll('.headline, .sub').forEach((e) => { e.style.whiteSpace = 'nowrap'; });
  return tb;
}

// 2 — logo reveal + what it is
scene('logo', T.logo[0], T.logo[1], { bg: 'dark', wipe: false }, (root) => {
  const lock = logoLockup(root, 230, 190);
  const tag = el('div', 'abs tagline', root); tag.textContent = 'A fan-made gramophone for RubberBand, a Hong Kong Cantopop band.'; tag.style.fontSize = `${TAG.sub}px`;
  tag.style.width = `${W}px`; tag.style.top = `${H / 2 + 165}px`;
  return (t) => {
    lock(prog(t, 0.1, 0.55), prog(t, 0.6, 1.4), 0, -40);
    const p = easeOutCubic(prog(t, 0.9, 1.25));
    tag.style.opacity = p; tag.style.transform = `translateY(${(1 - p) * 20}px)`;
  };
});

// 3 — three phones, three songs; phone 1 is the hero phone (below) that carries on into shots 4–9
const STACK_DROP = 90; // v26: phones sit lower so the one-line sub clears phone 1
const STACK_BASE = [{ x: 1000, y: 650 + STACK_DROP, z: 120 }, { x: 1320, y: 590 + STACK_DROP, z: 0 }, { x: 1640, y: 530 + STACK_DROP, z: -120 }]; // left phone on top
const CIAO_INK = '#0796A6'; // v12: shots 3, 4, 12: the teal of the “C” on RubberBand Ciao 2021's cover (sampled from the user's screenshot)
const STACK_SLIDE = { len: 0.7, step: 0.1, dx: 1100, dy: 120, drift: 30 };
const stackPose = (i, lt) => {
  const p = easeOutCubic(prog(lt, i * STACK_SLIDE.step, STACK_SLIDE.len + i * STACK_SLIDE.step));
  const b = STACK_BASE[i];
  return { x: b.x + (1 - p) * STACK_SLIDE.dx - lt * STACK_SLIDE.drift, y: b.y + (1 - p) * STACK_SLIDE.dy, z: b.z, rx: 12, ry: -32, rz: 6, s: 0.92 };
};
scene('stack', T.stack[0], T.stack[1], { bg: 'light', bug: true }, (root) => {
  const txt = featureText(root, { x: 120, y: 110, head: `Pick a ${acc('song.', CIAO_INK)}`, sub: 'All RubberBand songs, spinning on vinyl.', bg: 'light' });
  return (t) => {
    riseIn(txt.spans, t, T.stack[0] + 0.2);
  };
});

// 4–9 — text + backgrounds only; the phone itself is the hero layer
const LIE_TEXT = { x: 1030, y: 380 }; // v27: one-line taglines at the shared size fit inside the frame // shots 5–7: right of the lying phone
scene('dial', T.dial[0], T.dial[1], { bg: 'light', wipe: 'rtl', bug: true }, (root) => {
  const txt = featureText(root, { x: 180, y: 400, head: `Spin the ${acc('dial.', CIAO_INK)}`, sub: 'Find the album that takes you back.', bg: 'light' });
  return (t) => riseIn(txt.spans, t, T.dial[0] + 0.1);
});
scene('needle', T.needle[0], T.needle[1], { bg: 'dark', wipe: 'rtl', bug: true }, (root) => {
  const txt = featureText(root, { x: LIE_TEXT.x, y: LIE_TEXT.y, head: `Drop the ${acc('needle.', albumInk('dial', 'dark'))}`, sub: "Sit back. Let's enjoy the song.", bg: 'dark' });
  return (t) => riseIn(txt.spans, t, T.needle[0] + 0.25);
});
scene('arc', T.arc[0], T.arc[1], { bg: 'light', bug: true }, (root) => {
  const txt = featureText(root, { x: LIE_TEXT.x, y: LIE_TEXT.y, head: `Sweep the ${acc('tracklist.', albumInk('arc', 'light'))}`, sub: 'Every song, one swipe away.', bg: 'light' });
  return (t) => riseIn(txt.spans, t, T.arc[0] + 0.15);
});
scene('booklet', T.booklet[0], T.booklet[1], { bg: 'light', wipe: false, bug: true }, (root) => {
  const txt = featureText(root, { x: LIE_TEXT.x, y: LIE_TEXT.y, head: `Live the ${acc('lyrics.', albumInk('booklet', 'light'))}`, sub: "Feel the words. Find the line that's yours.", bg: 'light' });
  return (t) => riseIn(txt.spans, t, T.booklet[0] + 0.15);
});
scene('mv', T.mv[0], T.mv[1], { bg: 'dark', wipe: 'rtl', bug: true }, (root) => {
  const txt = featureText(root, { x: 1090, y: 430, head: `Watch the ${acc('story.', albumInk('mv', 'dark'))}`, sub: 'Step into the world behind the song.', bg: 'dark' });
  return (t) => riseIn(txt.spans, t, T.mv[0] + 0.1);
});
scene('fav', T.fav[0], T.fav[1], { bg: 'dark', bug: true }, (root) => {
  const txt = featureText(root, { x: 120, y: 430, head: `Tap the ${acc('heart.', albumInk('fav', 'dark'))}`, sub: 'Keep the songs you love close.', bg: 'dark' });
  return (t) => riseIn(txt.spans, t, T.fav[0] + 0.1);
});

// 10 — Duo postures (light): text + chips; the Duo is the hero Duo layer
const DUO_TEXT = { x: 150, y: 300, w: 760 }; // v26: 'Fold the phone.' on one line
const CHIP_GAP_Y = 44;
const CHIPS_OUT = [4.3, 4.6]; // Stand has held, then the chips leave before shot 11's wipe
const CHIP_IDLE = 'rgba(17,18,20,0.25)';
const stepInk = (step) => albumInk(step.shot, 'light');
const stepRgb = (step) => { const c = stepInk(step); return c.startsWith('#') ? hexRgb(c) : c.match(/\d+/g).map(Number); };
const GOO = { lead: 0.25, drop: 0.45, dropR: 0.5 }; // trailing edge delay, droplet start, droplet size as a share of the pill height
let duoHead = null;
scene('duo', T.duo[0], T.duo[1], { bg: 'light', bug: true }, (root) => {
  const txt = featureText(root, { x: DUO_TEXT.x, y: DUO_TEXT.y, head: `Fold the ${acc('phone.', INK)}`, sub: 'Your gramophone moves with you.', bg: 'light' });
  const accs = [...txt.box.querySelectorAll('.acc')];
  const row = el('div', 'abs chips', root); row.style.left = `${DUO_TEXT.x}px`;
  const goo = el('div', 'goo', row);
  const pill = el('div', 'goo-pill', goo);
  const drop = el('div', 'goo-drop', goo);
  const steps = DUO_STEPS.filter((s) => s.label);
  const chips = steps.map((step) => { const c = el('div', 'chip', row); c.textContent = step.label; return c; });
  const span = (c) => ({ l: c.offsetLeft, r: c.offsetLeft + c.offsetWidth, top: c.offsetTop, h: c.offsetHeight });
  return (t) => {
    const lt = t - T.duo[0];
    row.style.top = `${DUO_TEXT.y + txt.box.offsetHeight + CHIP_GAP_Y}px`;
    let { prev, cur, raw } = duoPoseAt(lt);
    if (!cur.label) { cur = prev; raw = 1; } // shot 11's Portrait: the chips stay on Stand
    const a = chips[Math.max(steps.indexOf(prev), 0)], b = chips[Math.max(steps.indexOf(cur), 0)];
    const A = span(a), B = span(b);
    const lead = easeOutCubic(raw), trail = easeInOutCubic(prog(raw, GOO.lead, 1));
    const right = B.l >= A.l; // moving right: right edge leads
    const L = right ? lerp(A.l, B.l, trail) : lerp(A.l, B.l, lead);
    const R = right ? lerp(A.r, B.r, lead) : lerp(A.r, B.r, trail);
    const col = mix(stepRgb(prev), stepRgb(cur), easeInOutCubic(raw));
    Object.assign(pill.style, { left: `${L}px`, width: `${R - L}px`, top: `${A.top}px`, height: `${A.h}px`, background: col });
    const dp = prog(raw, GOO.drop, 1); // a droplet left behind, pulled back into the pill
    const d = A.h * GOO.dropR * Math.sin(Math.PI * dp);
    const dx = right ? L - d * 0.6 : R + d * 0.6;
    Object.assign(drop.style, { left: `${dx - d / 2}px`, top: `${A.top + A.h / 2 - d / 2}px`, width: `${d}px`, height: `${d}px`, background: col });
    chips.forEach((c) => {
      const s = span(c), mid = (s.l + s.r) / 2, covered = mid > L && mid < R;
      c.style.color = covered ? '#fff' : INK_SUB; c.style.borderColor = covered ? 'transparent' : CHIP_IDLE;
    });
    accs.forEach((e) => { e.style.color = col; });
    row.style.opacity = easeOutCubic(prog(lt, 0.4, 0.8)) * (1 - easeInOutCubic(prog(lt, ...CHIPS_OUT))); // chips go before the wipe
    riseIn(txt.spans, t, T.duo[0] + 0.15);
  };
});

// 11 — every screen (dark): the hero Duo goes back to Portrait and moves left, then the others rise left to right
const GROUND = 800; // every device's visible bottom (screen px)
const LABEL_Y = 830;
// v27: devices arrive at the Duo posture pace (shot 10: a 0.45 s eased move per step), one every MULTI_GAP after the Duo settles;
// the full line-up then holds for one posture interval (1.3 s) before the CTA
// each device lands on a beat of the score (113 BPM, beat 0 = the needle downbeat): beats 42, 43.5, 45 — 1.5 beats apart
const MUSIC_BEAT = 60 / 113;
const beatTime = (n) => T.needle[0] + n * MUSIC_BEAT;
const MULTI_LAND_BEATS = { laptop: 42, phone: 43.5, homeview: 45 };
const MULTI_AT = Object.fromEntries(Object.entries(MULTI_LAND_BEATS).map(([k, n]) => [k, beatTime(n) - T.multi[0] - DUO_MOVE]));
const MULTI_FIRST = 0.85; // the Duo has moved left by then
const DUO_MULTI = { x: 300, s: 0.42, camRx: 0, camRy: 0, move: [0.2, MULTI_FIRST] }; // v27: the Duo leaves first, then the others follow on the same pace // faces the camera, like the others
const LABEL_W = 520;
const CAM_PERSPECTIVE = 2400; // .cam in index.html
/** v24: shot 4's camera, scaled with the phone: same view at any size + place (face stays flat, left wall + buttons show) */
const dialView = (x, y, s) => { const k = s / DIAL_POSE.s; return { perspective: CAM_PERSPECTIVE * k, ox: x - DIAL_VIEW.dx * k, oy: y - DIAL_VIEW.dy * k }; };
const MULTI_HEAD_AT = 1.0;
scene('multi', T.multi[0], T.multi[1], { bg: 'glow' }, (root) => {
  const cam = el('div', 'cam', root);
  cam.style.perspective = 'none'; // straight-on: no side walls showing
  const rig = el('div', 'rig', cam); rig.style.width = `${W}px`; rig.style.height = `${H}px`;
  const phoneCam = el('div', 'cam', root); // v24: the phone gets shot 4's camera, flat (no turn)
  const phoneRig = el('div', 'rig', phoneCam); phoneRig.style.width = `${W}px`; phoneRig.style.height = `${H}px`;
  const dev = {
    laptop: { ...makeLaptop(rig), x: 900, s: 0.44, at: MULTI_AT.laptop, clip: 'mLaptop', label: 'Computer / Tablet' },
    phone: { ...makePhone(phoneRig), x: 1400, s: 0.46, at: MULTI_AT.phone, clip: 'mPhone', label: 'Phone', view: true },
    homeview: { ...makeHomeview(rig), x: 1680, s: 0.27, at: MULTI_AT.homeview, clip: 'mHomeview', label: 'HomeView' },
  };
  Object.values(dev).forEach((d) => {
    const visH = (d.visH || d.h) * d.s;
    d.cy = GROUND - visH / 2 - (d.dy || 0) * d.s;
    d.shadow = el('div', 'dev-shadow', rig); d.shadow.style.width = `${d.w * d.s * (d.visH ? 0.72 : 0.95)}px`;
    d.root.parentElement.insertBefore(d.shadow, d.root); // v24: the phone sits in its own rig
    d.lab = el('div', 'abs label', rig); d.lab.textContent = d.label;
  });
  const duoLab = el('div', 'abs label', root); duoLab.textContent = 'Foldable';
  const head = textBlock(root, { x: 0, y: 110, head: `One gramophone. ${acc('Every screen.', 'var(--accent)')}`, headSize: TAG.head, align: 'center' });
  head.box.style.width = `${W}px`;
  const ARRIVE = DUO_MOVE; // v27: same move length as a Duo posture change
  const LABEL_IN = [0.1, 0.3];
  const RISE_FROM = 700;
  return (t) => {
    const mt = t - T.multi[0];
    Object.values(dev).forEach((d) => {
      const lt = mt - d.at;
      setFrame(d.img, d.clip, 0.3 + Math.max(lt, 0));
      const p = prog(lt, 0, ARRIVE);
      pose(d.root, { w: d.w, h: d.h, x: d.x, y: d.cy + (1 - easeInOutCubic(p)) * RISE_FROM, s: d.s, o: p > 0 ? 1 : 0 });
      if (d.view) { const dv = dialView(d.x, d.cy, d.s); phoneCam.style.perspective = `${dv.perspective}px`; phoneCam.style.perspectiveOrigin = `${dv.ox}px ${dv.oy}px`; }
      const sw = parseFloat(d.shadow.style.width);
      d.shadow.style.transform = `translate(${d.x - sw / 2}px, ${GROUND - 30}px)`; d.shadow.style.opacity = clamp(p * 1.5);
      d.lab.style.width = `${LABEL_W}px`;
      d.lab.style.transform = `translate(${d.x - LABEL_W / 2}px, ${LABEL_Y}px)`;
      d.lab.style.opacity = easeOutCubic(prog(lt, ARRIVE + LABEL_IN[0], ARRIVE + LABEL_IN[1]));
    });
    duoLab.style.width = `${LABEL_W}px`;
    duoLab.style.transform = `translate(${DUO_MULTI.x - LABEL_W / 2}px, ${LABEL_Y}px)`;
    duoLab.style.opacity = easeOutCubic(prog(mt, DUO_MULTI.move[1] + LABEL_IN[0], DUO_MULTI.move[1] + LABEL_IN[1]));
    riseIn(head.spans, t, T.multi[0] + MULTI_HEAD_AT); // once the Duo has cleared the top
  };
});

// 12 — call to action (light)
const CTA_SUB_STAGGER = 0.04;
const CTA_URL_Y = 800; // link sits at the bottom
scene('cta', T.cta[0], T.cta[1], { bg: 'light' }, (root) => {
  const icon = el('img', 'abs icon', root); icon.src = 'assets/icon-512.png'; icon.style.width = icon.style.height = '190px';
  const txt = textBlock(root, { x: 0, y: 420, head: `Open in your browser. ${acc('No install.', CIAO_INK)}`, sub: '<b>Add it to your Home Screen.</b> Music, one tap away.', headSize: TAG.head, subSize: TAG.sub, align: 'center', color: INK, subColor: INK_SUB });
  txt.box.style.width = `${W}px`;
  const url = el('div', 'abs pill-url', root); url.textContent = 'rgram.vercel.app'; url.style.background = CIAO_INK; url.style.color = '#fff'; // v17: pill matches the “No install.” teal
  return (t) => {
    const lt = t - T.cta[0];
    icon.style.transform = `translate(${(W - 190) / 2}px, 210px) scale(${easeOutBack(prog(lt, 0.05, 0.5))})`;
    riseIn(txt.head, t, T.cta[0] + 0.15);
    riseIn(txt.sub, t, T.cta[0] + 0.35, CTA_SUB_STAGGER);
    const up = easeOutBack(prog(lt, 0.7, 1.15));
    url.style.transform = `translate(${(W - url.offsetWidth) / 2}px, ${CTA_URL_Y + (1 - up) * 40}px) scale(${lerp(0.8, 1, up)})`;
    url.style.opacity = clamp(prog(lt, 0.7, 0.95));
  };
});

// 13 — end card (dark): lockup + required disclaimer (the URL is shown once, in shot 12)
const END_WARM_Y = 90; // v26: 'Made by fans, for fans.' under the logo …
const END_NOTE_Y = 160; // … then the disclaimer
scene('end', T.end[0], DURATION + 1, { bg: 'dark', wipe: 'rtl' }, (root) => {
  const lock = logoLockup(root, 200, 165);
  const note = el('div', 'abs label', root); note.textContent = 'Unofficial · Not affiliated with RubberBand';
  const warm = el('div', 'abs label', root); warm.textContent = 'Made by fans, for fans.'; // v26: warm line above the disclaimer
  Object.assign(warm.style, { fontSize: `${TAG.sub}px`, color: 'rgba(239, 233, 223, 0.95)', letterSpacing: '0.02em', textTransform: 'none' });
  Object.assign(note.style, { fontSize: '30px', color: 'rgba(239, 233, 223, 0.8)' });
  const FADE_OUT = [DURATION - 0.35, DURATION];
  return (t) => {
    const lt = t - T.end[0];
    lock(prog(lt, 0, 0.3), prog(lt, 0.1, 0.5), 0, -60, false);
    note.style.width = `${W}px`;
    note.style.transform = `translate(0, ${H / 2 + END_NOTE_Y}px)`; note.style.opacity = easeOutCubic(prog(lt, 0.6, 0.85));
    warm.style.width = `${W}px`;
    warm.style.transform = `translate(0, ${H / 2 + END_WARM_Y}px)`; warm.style.opacity = easeOutCubic(prog(lt, 0.45, 0.7));
    stage.style.opacity = 1 - easeInOutCubic(prog(t, ...FADE_OUT));
  };
});

// =====================================================================
// hero layers: one phone through shots 3–9, one Duo through shots 10–11 (drawn over the scenes)
// =====================================================================
// stack phones 2 + 3 (stills), in their own layer so the dial wipe can take them away
const stackLayer = layer('stack-extras');
const stackCam = el('div', 'cam', stackLayer);
const STACK_STILLS = [null, 'stack2', 'stack3']; // lyrics · MV
const stackPhones = STACK_STILLS.map((name) => (name ? { ...makePhone(stackCam), name } : null));

const heroLayer = layer('hero-phone');
const heroCam = el('div', 'cam', heroLayer);
const hero = makePhone(heroCam);
const heroScreen = hero.img.parentElement;
const heroImgB = el('img', 'hero-b', heroScreen); // incoming content, cross-faded during a move
heroScreen.insertBefore(heroImgB, heroScreen.querySelector('.glass'));
const HERO_MOVE = 0.7;
// ---------- v12: on-screen touch indicator (finger dot + ripple), keyed on the clip's own time ----------
const CTRL = { // control centres in the recorded phone screen (CSS px, from the probe + frames)
  knob: { x: 94, y: 799 }, spindle: { x: 339, y: 582 }, booklet: { x: 40, y: 649 }, mvBtn: { x: 40, y: 696 }, heart: { x: 97, y: 109 }, rows: { x: 215, y: 614 },
};
const TOUCH_DOT = 46; // finger dot (CSS px)
const TAP = { pre: 0.28, post: 0.22, press: 0.08, fade: 0.1 }; // dot shows from pre before the tap to post after
const RING = { len: 0.55, maxPx: 96 };
const DRAG_R = 46, DRAG_A0 = -90, DRAG_STEP_S = 0.135, DRAG_STEP_DEG = 3, DRAG_HOLD = 0.5; // record/session.cjs dragUntil: −3° a step, 500 ms hold before the lift
const SWIPE_PX = 70; // arc rows: finger up for the sweep down, back down for the sweep up
const tap = (clip, at, p) => ({ clip, kind: 'tap', at, p });
const drag = (clip, from, to, path) => ({ clip, kind: 'drag', from, to, path });
const knobPath = (u, from, to) => { // counter-clockwise around the knob centre at the recorded pace
  const moving = Math.max(to - DRAG_HOLD - from, 0), steps = moving / DRAG_STEP_S;
  const a = (DRAG_A0 - DRAG_STEP_DEG * steps * Math.min(u * (to - from) / Math.max(moving, 1e-6), 1)) * Math.PI / 180;
  return { x: CTRL.knob.x + DRAG_R * Math.cos(a), y: CTRL.knob.y + DRAG_R * Math.sin(a) };
};
const swipePath = (u) => ({ x: CTRL.rows.x, y: CTRL.rows.y + SWIPE_PX / 2 - SWIPE_PX * Math.sin(Math.PI * u) });
const touchDot = el('div', 'touch', heroScreen);
const touchRing = el('div', 'ripple touch-ring', heroScreen);
function placeCircle(node, p, d, opacity) {
  Object.assign(node.style, { left: `${p.x - d / 2}px`, top: `${p.y - d / 2}px`, width: `${d}px`, height: `${d}px`, opacity });
}
function touchState(ev, src) {
  if (ev.kind === 'tap') {
    const d = src - ev.at;
    if (d < -TAP.pre || d > Math.max(TAP.post, RING.len)) return null;
    const dotA = d <= TAP.post ? Math.min(prog(d, -TAP.pre, -TAP.pre + TAP.fade), 1 - prog(d, TAP.post - TAP.fade, TAP.post)) : 0;
    const press = 1 - 0.18 * (1 - Math.min(Math.abs(d) / TAP.press, 1));
    return { p: ev.p, dotA, dotS: press, ring: d >= 0 ? prog(d, 0, RING.len) : -1 };
  }
  if (src < ev.from - TAP.pre || src > ev.to + TAP.post) return null;
  const u = prog(src, ev.from, ev.to);
  const dotA = Math.min(prog(src, ev.from - TAP.pre, ev.from - TAP.pre + TAP.fade), 1 - prog(src, ev.to, ev.to + TAP.post));
  return { p: ev.path(u), dotA, dotS: 1, ring: -1 };
}
function drawTouches(c) {
  const st = TOUCHES.filter((ev) => ev.clip === c.clip).map((ev) => touchState(ev, c.src)).find(Boolean);
  if (!st) { touchDot.style.opacity = 0; touchRing.style.opacity = 0; return; }
  placeCircle(touchDot, st.p, TOUCH_DOT * st.dotS, st.dotA);
  if (st.ring >= 0 && st.ring < 1) placeCircle(touchRing, st.p, TOUCH_DOT + easeOutCubic(st.ring) * (RING.maxPx - TOUCH_DOT), 1 - st.ring);
  else touchRing.style.opacity = 0;
}
const ARC_LIFT = 'brightness(1.42) contrast(1.15)'; // lift the dim list rows
const FLAT = { rx: 0, ry: 0, rz: 0 }; // facing the camera
const LIE = { rx: 50, ry: -6, rz: -28 }; // lying on its back, shots 5–7
const LIE_DRIFT = { x: 600, y: 600, s: 1.32, vx: -4, vy: -4, vs: 0.008 }; // one slow drift across shots 5–7 (per second)
const lying = (t) => { const d = t - T.needle[0]; return { ...LIE, x: LIE_DRIFT.x + d * LIE_DRIFT.vx, y: LIE_DRIFT.y + d * LIE_DRIFT.vy, s: LIE_DRIFT.s + d * LIE_DRIFT.vs }; };
const FAV_TAP = 1.0; // the tap lands this long into the shot, after the slide up
const ARC_SRC = 1.0;
const DIAL_SRC = -0.3; // v12: from just before the knob tap, so the tap + drag show (the ring's close falls after the shot)
const STACK1_SRC0 = 0.3; // 發現號 already playing, real speed
const NEEDLE_SRC = 0.15; // after the play mark: list closed, arm on its way down (no dark list frame)
const BOOKLET_TAP = 0.8; // v16: the 歌書 tap lands after the phone has stood up (move ends at 0.4)
const MV_TAP = 0.45; // v12: the 觀看 MV tap lands this long into the shot
const DIAL_POSE = { x: 1330, y: 545, s: 1.06 }; // v23: shot 4 holds still (no drift)
const MV_START = { x: 640, y: DIAL_POSE.y, s: DIAL_POSE.s }; // v23: same height + size as shot 4, left of the text
const DIAL_VIEW = { dx: DIAL_POSE.x - W / 2, dy: DIAL_POSE.y - H / 2 }; // v23: shot 4 sees the phone from this offset, so its left wall + buttons show; shots 7–9 keep that view
const MV_TV = { x: 640, y: 200, s: 1.65 }; // then up + in on the TV
const MV_PUSH = [0.95, 1.75];
const FAV_UP = { x: 1460, y: 940, s: MV_TV.s }; // same scale as the MV close-up; moves up + over to the right, so the ♥ sits near the frame's upper middle
const HERO = [
  { key: 'stack', pose: (lt) => stackPose(0, lt), content: (lt) => ({ clip: 'stack1', src: STACK1_SRC0 + Math.max(lt, 0) }) },
  { key: 'dial', pose: () => ({ ...FLAT, ...DIAL_POSE }), view: true,
    content: (lt) => ({ clip: 'dial', src: MARK('dial', 'dial') + DIAL_SRC + Math.max(lt, 0) }) },
  { key: 'needle', pose: (lt) => lying(T.needle[0] + lt),
    content: (lt) => ({ clip: 'dial', src: MARK('dial', 'play') + NEEDLE_SRC + Math.max(lt, 0) }) },
  { key: 'arc', pose: (lt) => lying(T.arc[0] + lt),
    content: (lt) => ({ clip: 'arc', src: MARK('arc', 'list') + ARC_SRC + Math.max(lt, 0), filter: ARC_LIFT }) },
  { key: 'booklet', pose: () => ({ ...FLAT, ...MV_START }), view: true, // v16: stands up on the way in (the 0.7 s move), upright before the 歌書 tap, already where shot 8 starts
    content: (lt) => ({ clip: 'booklet', src: MARK('booklet', 'booklet') - BOOKLET_TAP + Math.max(lt, 0) }) },
  { key: 'mv', pose: (lt) => { const p = easeInOutCubic(prog(lt, ...MV_PUSH)); return { ...FLAT, x: lerp(MV_START.x, MV_TV.x, p), y: lerp(MV_START.y, MV_TV.y, p), s: lerp(MV_START.s, MV_TV.s, p) }; }, view: true,
    content: (lt) => ({ clip: 'mvTap', src: MARK('mvTap', 'mv') - MV_TAP + Math.max(lt, 0) }) },
  { key: 'fav', pose: () => ({ ...FLAT, ...FAV_UP }), view: true, // v12: from the MV, no zoom-out: the same phone slides up + right to the ♥ while the album + song change
    content: (lt) => ({ clip: 'fav', src: MARK('fav', 'fav') - FAV_TAP + Math.max(lt, 0) }) },
].map((h) => ({ ...h, start: T[h.key][0] }));
const TOUCHES = [
  tap('dial', MARK('dial', 'dial'), CTRL.knob),
  drag('dial', MARK('dial', 'drag'), MARK('dial', 'dialDone'), (u) => knobPath(u, MARK('dial', 'drag'), MARK('dial', 'dialDone'))),
  tap('dial', MARK('dial', 'play') + NEEDLE_SRC + 0.32, CTRL.spindle), // the real tap sits on the dark list frame we skip; shown as the arm starts down
  drag('arc', MARK('arc', 'sweep'), MARK('arc', 'picked'), swipePath),
  tap('booklet', MARK('booklet', 'booklet'), CTRL.booklet),
  tap('mvTap', MARK('mvTap', 'mv'), CTRL.mvBtn),
  tap('fav', MARK('fav', 'fav'), CTRL.heart),
];
const POSE_KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'];
const blendPose = (a, b, p) => Object.fromEntries(POSE_KEYS.map((k) => [k, lerp(a[k] || 0, b[k] || 0, p)]));
function paintContent(img, c) {
  setFrame(img, c.clip, c.src);
  img.style.filter = c.filter || ''; img.style.maskImage = c.mask || ''; img.style.webkitMaskImage = c.mask || '';
}
function heroAt(t) {
  let i = 0;
  while (i + 1 < HERO.length && t >= HERO[i + 1].start - WIPE_LEAD) i++;
  const cur = HERO[i], prev = HERO[Math.max(i - 1, 0)];
  const raw = i === 0 ? 1 : prog(t, cur.start - WIPE_LEAD, cur.start - WIPE_LEAD + HERO_MOVE);
  return { cur, prev, raw };
}
function drawHero(t) {
  const { cur, prev, raw } = heroAt(t);
  const p = easeInOutCubic(raw);
  const hp = blendPose(prev.pose(t - prev.start), cur.pose(t - cur.start), p);
  pose(hero.root, { ...hero, ...hp });
  const v = lerp(prev.view ? 1 : 0, cur.view ? 1 : 0, p); // v23: camera origin follows the phone at shot 4's offset
  const dv = dialView(hp.x, hp.y, hp.s);
  heroCam.style.perspective = `${lerp(CAM_PERSPECTIVE, dv.perspective, v)}px`;
  heroCam.style.perspectiveOrigin = `${lerp(W / 2, dv.ox, v)}px ${lerp(H / 2, dv.oy, v)}px`;
  const moving = raw < 1;
  paintContent(hero.img, (moving ? prev : cur).content(t - (moving ? prev : cur).start));
  heroImgB.style.opacity = moving ? easeInOutCubic(prog(raw, 0.35, 0.65)) : 0;
  if (moving) paintContent(heroImgB, cur.content(t - cur.start));
  drawTouches(moving && raw >= 0.5 ? cur.content(t - cur.start) : (moving ? prev : cur).content(t - (moving ? prev : cur).start));
}

const duoLayer = layer('hero-duo');
const duoCam = el('div', 'cam', duoLayer);
const duo = makeFoldable(duoCam);
const DUO_HOME = { x: 1270, y: 540 };
const DUO_SRC0 = 0; // each posture's clip from its start: shot 11's 6.5 s fits the 6.47 s take
function drawDuo(t) {
  const lt = t - T.duo[0];
  const { pose: dp, step } = duoPoseAt(lt);
  duo.draw(dp);
  duo.show(step, DUO_SRC0 + Math.max(lt - Math.max(step.from, 0), 0));
  const zin = easeOutExpo(prog(lt, -0.2, 0.5));
  const mt = t - T.multi[0];
  const m = easeInOutCubic(prog(mt, ...DUO_MULTI.move));
  const cam = { ...dp, camRx: lerp(dp.camRx, DUO_MULTI.camRx, m), camRy: lerp(dp.camRy, DUO_MULTI.camRy, m) };
  const s = lerp(DUO_SCALE * lerp(0.9, 1, zin), DUO_MULTI.s, m);
  const x = lerp(DUO_HOME.x, DUO_MULTI.x, m);
  duoCam.style.perspectiveOrigin = `${lerp(W / 2, x, m)}px ${H / 2}px`; // straight-on once it sits in the line-up
  duo.place(x, DUO_HOME.y, s, cam);
  if (m > 0) { // drop the feet onto the shared ground line
    const fit = DUO_HOME.y + (GROUND - duo.bottom());
    duo.place(x, lerp(DUO_HOME.y, fit, m), s, cam);
  }
  duo.ground();
}

// ---------- driver ----------
const HERO_SPAN = [T.stack[0] - WIPE_LEAD, T.duo[0] - WIPE_LEAD + WIPE_LEN];
const DUO_SPAN = [T.duo[0] - WIPE_LEAD, T.cta[0] - WIPE_LEAD + WIPE_LEN];
function showLayer(node, t, [a, b]) { const on = t >= a && t < b; node.classList.toggle('hidden', !on); return on; }
window.DURATION = DURATION;
window.renderAt = async (t) => {
  pending.length = 0;
  stage.style.opacity = 1;
  for (const s of scenes) {
    const on = t >= s.show && t < s.hide;
    s.root.classList.toggle('hidden', !on);
    if (!on) continue;
    s.update(t);
    if (s.wipe) diagReveal(s.root, prog(t, s.show, s.show + WIPE_LEN), s.wipe);
  }
  const dialWipe = sceneWipe('dial'), duoWipe = sceneWipe('duo'), ctaWipe = sceneWipe('cta');
  if (showLayer(stackLayer, t, [T.stack[0], dialWipe.show + WIPE_LEN])) {
    stackPhones.forEach((ph, i) => { if (!ph) return; setStill(ph.img, ph.name); pose(ph.root, { ...ph, ...stackPose(i, t - T.stack[0]) }); });
    diagHide(stackLayer, prog(t, dialWipe.show, dialWipe.show + WIPE_LEN), 'rtl');
  }
  if (showLayer(heroLayer, t, HERO_SPAN)) {
    drawHero(t);
    diagHide(heroLayer, prog(t, duoWipe.show, duoWipe.show + WIPE_LEN), 'ltr');
  }
  if (showLayer(duoLayer, t, DUO_SPAN)) {
    drawDuo(t);
    duoLayer.style.clipPath = 'none';
    if (t < T.duo[0] + 1) diagReveal(duoLayer, prog(t, duoWipe.show, duoWipe.show + WIPE_LEN), 'ltr');
    else diagHide(duoLayer, prog(t, ctaWipe.show, ctaWipe.show + WIPE_LEN), 'ltr');
  }
  await Promise.all(pending);
};
window.ready = document.fonts.ready;
