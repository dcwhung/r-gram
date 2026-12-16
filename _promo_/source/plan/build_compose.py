"""rec7/<clip>/ screencasts -> clips7/<clip>.mp4 (60 fps) -> compose/frames/<clip>/%05d.jpg; writes compose/plan.js.
Usage: python3 plan/build_compose.py [clip ...]   (no args = every clip in rec7)"""
import json, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REC, CLIPS, COMPOSE = ROOT / 'rec7', ROOT / 'clips7', ROOT / 'compose'
FRAMES, STILLS = COMPOSE / 'frames', COMPOSE / 'stills'
JPEG_Q = 2  # ffmpeg -q:v (lower = better); v28: 2 (was 3) for the 2× clips
MARK_DIGITS = 3


def build_clip(name):
    CLIPS.mkdir(exist_ok=True)
    mp4 = CLIPS / f'{name}.mp4'
    subprocess.run([sys.executable, str(ROOT / 'record/tovideo.py'), str(REC / name), str(mp4)], check=True, stdout=subprocess.DEVNULL)
    out = FRAMES / name
    shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp4), '-q:v', str(JPEG_Q), str(out / '%05d.jpg')], check=True)
    meta = json.loads((REC / name / 'frames.json').read_text())
    return {'frames': len(list(out.glob('*.jpg'))), 'mark': {k: round(v, MARK_DIGITS) for k, v in meta['markers'].items()}}


def main():
    names = sys.argv[1:] or sorted(p.name for p in REC.iterdir() if (p / 'frames.json').exists())
    plan_js = COMPOSE / 'plan.js'
    clips = {}
    if plan_js.exists() and sys.argv[1:]:
        s = plan_js.read_text(encoding='utf-8')
        clips = json.loads(s[s.index('{'):s.rindex('}') + 1]).get('clips', {})
    for n in names:
        clips[n] = build_clip(n)
        print(n, clips[n])
    STILLS.mkdir(exist_ok=True)
    for f in (REC / 'stills').glob('*.jpg'):
        shutil.copy(f, STILLS / f.name)
    shots = json.loads((ROOT / 'plan/plan.json').read_text(encoding='utf-8'))['shots']
    plan_js.write_text('window.PLAN = ' + json.dumps({'shots': shots, 'clips': clips}, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')


if __name__ == '__main__':
    main()
