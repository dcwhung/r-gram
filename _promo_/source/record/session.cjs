// One shot per run: node session.cjs <outDir> <job>. Album / track come from ../plan/plan.json.
const fs = require('fs');
const path = require('path');
const { mount, launch, ORIGIN } = require('./app.cjs');
const { startRecording } = require('./recorder.cjs');

const PLAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../plan/plan.json'), 'utf8')).shots;
const TOUCH = { isMobile: true, hasTouch: true };
const VIEW = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...TOUCH },
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 },
  duoLand: { viewport: { width: 876, height: 612 }, deviceScaleFactor: 2, ...TOUCH },
  duoPort: { viewport: { width: 612, height: 876 }, deviceScaleFactor: 2, ...TOUCH },
  duoClosed: { viewport: { width: 426, height: 612 }, deviceScaleFactor: 2, ...TOUCH },
  duoStand: { viewport: { width: 612, height: 426 }, deviceScaleFactor: 2 }, // as the Device Simulator shows it (fine pointer)
  homeview: { viewport: { width: 544, height: 544 }, deviceScaleFactor: 2, ...TOUCH },
};
// job -> [viewport, plan shot, flow]
// v7: shot 3's first phone is the dial clip's first frame (one continuous take), so it has no still job
const JOBS = {
  stack1: ['phone', 'stack1', 'hold'], // shot 3 phone 1: 發現號 playing at real speed
  stack2: ['phone', 'stack2', 'stillBooklet'], stack3: ['phone', 'stack3', 'stillMv'],
  dial: ['phone', 'dial', 'dialNeedle'], arc: ['phone', 'arc', 'arc'], booklet: ['phone', 'booklet', 'booklet'],
  fav: ['phone', 'fav', 'fav'], mv: ['phone', 'mv', 'mv'], mvTap: ['phone', 'mv', 'mvTap'], probe: ['phone', 'fav', 'probe'],
  duoClosed: ['duoClosed', 'duoClosed', 'hold'], duoOpen: ['duoLand', 'duoOpen', 'hold'],
  duoPort: ['duoPort', 'duoPort', 'hold'], duoStand: ['duoStand', 'duoStand', 'hold'],
  duoPortB: ['duoPort', 'duoStand', 'hold'], // same song as Stand, for Stand → Portrait in shot 11
  mLaptop: ['laptop', 'mLaptop', 'hold'], mPhone: ['phone', 'mPhone', 'hold'], mHomeview: ['homeview', 'mHomeview', 'hold'],
};
const BOOT_MS = 7000;
const STEP_MS = 150;
const MAX_STEPS = 40;
const SEEK = { audio: 40, lyrics: 48, video: 35 }; // seconds into the song / MV
const HOLD_MS = 6500;
const MV_READY = { tries: 60, ms: 150 };
const ARC_SWEEP = { steps: 3, ms: 380 };
const DRAG = { r: 46, stepDeg: 3, stepMs: 120 }; // v10: slow enough to see the disc stack follow the finger

const [, , OUT, JOB] = process.argv;
const [VIEW_KEY, SHOT_KEY, FLOW] = JOBS[JOB];
const SHOT = PLAN[SHOT_KEY];
const wait = (p, ms) => p.waitForTimeout(ms);
const knobOf = (p) => p.getByRole('slider', { name: '選擇唱片' });
const spindle = (p) => p.getByRole('button', { name: /^播放《/ }).first();
const blur = (p) => p.evaluate(() => document.activeElement && document.activeElement.blur());

async function dialKeys(p, title) {
  const knob = knobOf(p);
  await knob.click(); await wait(p, 800); await knob.focus();
  for (let i = 0; i < MAX_STEPS && (await knob.getAttribute('aria-valuetext')) !== title; i++) { await p.keyboard.press('ArrowRight'); await wait(p, STEP_MS); }
  if ((await knob.getAttribute('aria-valuetext')) !== title) throw new Error('dial never reached ' + title);
}
async function choose(p, title) { await dialKeys(p, title); await p.keyboard.press('Enter'); await wait(p, 2200); }
/** with the list open, centre track `no` and press the spindle: plays it with the arm swing */
async function cueAndPlay(p, no, rec) {
  await p.getByLabel('開啟歌單').first().click({ force: true }); await wait(p, 1500);
  await p.getByRole('listbox').first().focus();
  for (let i = 1; i < no; i++) { await p.keyboard.press('ArrowDown'); await wait(p, 350); }
  await wait(p, 700);
  const label = await spindle(p).getAttribute('aria-label');
  if (!label.includes(`第 ${no} 首`)) throw new Error('cue failed: ' + label);
  if (rec) rec.mark('play');
  await spindle(p).click({ force: true }); await wait(p, 300); await blur(p);
}
async function seek(p, kind, sec) {
  await p.evaluate(([kind, sec]) => (window.__media || []).filter((m) => m.tagName.toLowerCase() === kind)
    .forEach((m) => { if (!m.duration || m.duration > sec + 5) m.currentTime = sec; }), [kind, sec]);
}
async function dragUntil(p, title) {
  const knob = knobOf(p);
  const bb = await knob.boundingBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
  const at = (deg) => [cx + DRAG.r * Math.cos(deg * Math.PI / 180), cy + DRAG.r * Math.sin(deg * Math.PI / 180)];
  let a = -90;
  await p.mouse.move(...at(a)); await p.mouse.down();
  const dir = SHOT.dialDir || 1; // −1 = counter-clockwise on the letter ring
  for (let i = 0; i < 200 && (await knob.getAttribute('aria-valuetext')) !== title; i++) { a += dir * DRAG.stepDeg; await p.mouse.move(...at(a)); await wait(p, DRAG.stepMs); }
  await wait(p, 500); await p.mouse.up();
}
/** start track 1 from the spindle, then skip with the disc face's keys (works in every stage mode) */
async function playing(p, want = SHOT) {
  await choose(p, want.album); await blur(p);
  await spindle(p).click({ force: true }); await wait(p, 2500);
  const face = p.locator('[aria-description*="下一首"]').first();
  for (let i = 1; i < want.trackNo; i++) { await face.focus(); await p.keyboard.press('ArrowDown'); await wait(p, 900); }
  await wait(p, 1500); await blur(p);
  const now = await p.evaluate(() => (window.__media || []).filter((m) => m.tagName === 'AUDIO' && !m.paused).map((m) => decodeURIComponent(m.src)).join());
  if (!now.includes(want.track)) throw new Error('not playing the planned track: ' + now);
  await seek(p, 'audio', SEEK.audio); await wait(p, 1200); await p.mouse.move(1, 1);
}

const FLOWS = {
  async dialNeedle(p) {
    await playing(p, { album: SHOT.startAlbum, trackNo: SHOT.startTrackNo, track: SHOT.startTrack }); await wait(p, 1500);
    const rec = await startRecording(p, `${OUT}/${JOB}`);
    try {
      await wait(p, 1000);
      rec.mark('dial'); await knobOf(p).click(); await wait(p, 900); // open the letter ring from the playing view
      rec.mark('drag'); await dragUntil(p, SHOT.album); rec.mark('dialDone');
      await wait(p, 900); await knobOf(p).focus(); await p.keyboard.press('Enter'); rec.mark('dialClose');
      await wait(p, 1500);
      await cueAndPlay(p, SHOT.trackNo, rec);
      await wait(p, 4000); rec.mark('end');
    } finally { await rec.stop(); }
  },
  async arc(p) {
    await playing(p);
    await record(p, async (rec) => {
      await wait(p, 600); rec.mark('list'); await p.getByLabel('開啟歌單').first().click({ force: true });
      await wait(p, 1600);
      // v10: sweep a few tracks down the arc, then back up to the playing track
      const list = p.getByRole('listbox').first(); await list.focus(); rec.mark('sweep');
      for (let i = 0; i < ARC_SWEEP.steps; i++) { await p.keyboard.press('ArrowDown'); await wait(p, ARC_SWEEP.ms); }
      for (let i = 0; i < ARC_SWEEP.steps; i++) { await p.keyboard.press('ArrowUp'); await wait(p, ARC_SWEEP.ms); }
      rec.mark('picked'); await wait(p, 2200);
    });
  },
  async booklet(p) {
    await playing(p); await seek(p, 'audio', SEEK.lyrics); await wait(p, 800);
    await record(p, async (rec) => { await wait(p, 600); rec.mark('booklet'); await p.getByRole('button', { name: '歌書：歌詞及創作人員' }).click(); await wait(p, 5500); });
  },
  async fav(p) {
    await playing(p);
    await record(p, async (rec) => { await wait(p, 600); rec.mark('fav'); await p.getByRole('button', { name: '收藏這首歌' }).first().click(); await wait(p, 3000); });
  },
  async mv(p) {
    await playing(p); await p.getByRole('button', { name: '觀看 MV' }).click(); await wait(p, 7000);
    await seek(p, 'video', SEEK.video); await wait(p, 1500); await blur(p);
    await record(p, async () => wait(p, HOLD_MS));
  },
  async probe(p) { // v12: where the controls sit in the phone viewport (CSS px), for the touch overlay
    await playing(p);
    const box = async (loc) => { const b = await loc.first().boundingBox({ timeout: 2000 }).catch(() => null); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; };
    const out = { knob: await box(knobOf(p)), spindle: await box(spindle(p)),
      booklet: await box(p.getByRole('button', { name: '歌書：歌詞及創作人員' })), mv: await box(p.getByRole('button', { name: '觀看 MV' })),
      heart: await box(p.getByRole('button', { name: '收藏這首歌' })), listBtn: await box(p.getByLabel('開啟歌單')) };
    await p.getByLabel('開啟歌單').first().click({ force: true }); await wait(p, 1600);
    out.listbox = await box(p.getByRole('listbox'));
    out.options = await p.getByRole('option').evaluateAll((els) => els.slice(0, 6).map((e) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, text: e.textContent.trim().slice(0, 12) }; }));
    console.log('PROBE ' + JSON.stringify(out));
  },
  async mvTap(p) { // v12: the tap on 觀看 MV, the TV rising, then the MV already in its story
    await playing(p);
    await record(p, async (rec) => {
      await wait(p, 600); rec.mark('mv'); await p.getByRole('button', { name: '觀看 MV' }).click();
      for (let i = 0; i < MV_READY.tries && !(await p.evaluate(() => (window.__media || []).some((m) => m.tagName === 'VIDEO' && m.readyState >= 2))); i++) await wait(p, MV_READY.ms);
      rec.mark('ready'); await seek(p, 'video', SEEK.video); rec.mark('seeked'); await blur(p); await wait(p, 4500);
    });
  },
  async hold(p) { await playing(p); await record(p, async () => wait(p, HOLD_MS)); },
  async stillPlay(p) { await playing(p); await wait(p, 1500); await still(p); },
  async stillBooklet(p) { await playing(p); await seek(p, 'audio', SEEK.lyrics); await p.getByRole('button', { name: '歌書：歌詞及創作人員' }).click(); await wait(p, 3500); await still(p); },
  async stillMv(p) { await playing(p); await p.getByRole('button', { name: '觀看 MV' }).click(); await wait(p, 7000); await seek(p, 'video', SEEK.video); await wait(p, 2500); await blur(p); await still(p); },
};
async function record(p, body) {
  const rec = await startRecording(p, `${OUT}/${JOB}`);
  try { rec.mark('start'); await body(rec); rec.mark('end'); } finally { await rec.stop(); }
}
async function still(p) { fs.mkdirSync(`${OUT}/stills`, { recursive: true }); await p.screenshot({ path: `${OUT}/stills/${JOB}.jpg`, type: 'jpeg', quality: 92 }); }

(async () => {
  const b = await launch();
  const ctx = await b.newContext({ ...VIEW[VIEW_KEY], serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) { (window.__media ||= []).includes(this) || window.__media.push(this); return play.apply(this, args); };
  });
  await mount(ctx);
  const p = await ctx.newPage();
  await p.goto(ORIGIN + '/'); await wait(p, BOOT_MS);
  try { await FLOWS[FLOW](p); console.log(JOB, 'ok'); }
  catch (e) { console.log(JOB, 'FAIL', e.message.slice(0, 200)); await p.screenshot({ path: `${OUT}/${JOB}_fail.png` }); process.exitCode = 1; }
  finally { await b.close(); }
})();
