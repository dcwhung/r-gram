"""frames.json (variable-rate screencast) -> constant 60fps H.264 clip via ffmpeg concat demuxer."""
import json, subprocess, sys
from pathlib import Path
FPS = 60
d = Path(sys.argv[1]); out = sys.argv[2]
meta = json.loads((d / 'frames.json').read_text())
fr = meta['frames']
lines = []
for a, b in zip(fr, fr[1:] + [None]):
    dur = (b['t'] - a['t']) if b else 1 / FPS
    lines += [f"file '{a['file']}'", f"duration {max(dur, 0.001):.4f}"]
lines.append(f"file '{fr[-1]['file']}'")
(d / 'concat.txt').write_text('\n'.join(lines))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(d / 'concat.txt'),
                '-vf', f'fps={FPS},scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '10', '-preset', 'medium',
                '-pix_fmt', 'yuv420p', out], check=True)
print(out, 'markers', meta['markers'], 'frames', len(fr), 'span', round(fr[-1]['t'], 2))
