"""Per-shot tempo of a score: (1) librosa.feature.tempo on each shot window, (2) median inter-beat interval of
librosa.beat.beat_track (whole file) inside each window. Usage: shot_tempo_v26.py <wav> [prior_bpm]"""
import sys
import numpy as np, soundfile as sf, librosa
SR_A = 22050
SHOT_START_S = (0.0, 2.5, 5.678, 9.356, 12.533, 15.711, 18.889, 22.067, 25.244, 30.422, 34.322, 37.5, 40.0)
SHOTS = ('logo','stack','dial','needle','arc','booklet','mv','fav','duo','multi','cta','end')
x, sr = sf.read(sys.argv[1]); y = librosa.resample(x.mean(axis=1), orig_sr=sr, target_sr=SR_A)
prior = float(sys.argv[2]) if len(sys.argv) > 2 else 120
oenv = librosa.onset.onset_strength(y=y, sr=SR_A)
_, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=SR_A, start_bpm=prior, units='time')
for s, a, b in zip(SHOTS, SHOT_START_S, SHOT_START_S[1:]):
    seg = oenv[librosa.time_to_frames(a, sr=SR_A):librosa.time_to_frames(b, sr=SR_A)]
    t = librosa.feature.tempo(onset_envelope=seg, sr=SR_A, start_bpm=prior)[0]
    ib = np.diff(beats[(beats >= a) & (beats < b)])
    print(f'{s:8s} window-tempo {t:6.1f}   beat-IBI {60/np.median(ib) if len(ib) else float("nan"):6.1f}  (n={len(ib)})')
