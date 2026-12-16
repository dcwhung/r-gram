// CDP screencast recorder: lossless-ish JPEG frames with wall-clock timestamps + named markers.
const fs = require('fs');
const path = require('path');
const JPEG_QUALITY = 90; // v28: 2× frames (was 92 at 1×)

async function startRecording(page, dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  const markers = [];
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, file), Buffer.from(data, 'base64'));
    frames.push({ file, ts: metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  // v28: capture at device pixels (viewport × devicePixelRatio), not CSS pixels — 2× sharper source
  const vp = page.viewportSize();
  const dpr = await page.evaluate(() => window.devicePixelRatio);
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: JPEG_QUALITY, everyNthFrame: 1, maxWidth: Math.round(vp.width * dpr), maxHeight: Math.round(vp.height * dpr) });
  const mark = (name) => { markers.push({ name, ts: Date.now() / 1000 }); console.log('mark', name); };
  const stop = async () => {
    await cdp.send('Page.stopScreencast');
    const t0 = frames[0].ts;
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({
      frames: frames.map((f) => ({ file: f.file, t: f.ts - t0 })),
      markers: Object.fromEntries(markers.map((m) => [m.name, m.ts - t0])),
    }, null, 1));
  };
  return { mark, stop };
}
module.exports = { startRecording };
