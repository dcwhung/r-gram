"""A3 checks: per-shot RMS, per-shot tempo (onset autocorrelation), multi build segments, multi→CTA transition."""
import sys
import numpy as np, soundfile as sf, librosa
SST = (0.0, 2.5, 5.678, 9.356, 12.533, 15.711, 18.889, 22.067, 25.244, 30.422, 34.322, 37.5, 40.0)
SH = ('logo','stack','dial','needle','arc','booklet','mv','fav','duo','multi','cta','end')
HOP = 64
def rms(m, sr, a, b): return 20*np.log10(np.sqrt((m[int(a*sr):int(b*sr)]**2).mean())+1e-12)
for f in sys.argv[1:]:
    x, sr = sf.read(f); m = x.mean(1)
    o = librosa.onset.onset_strength(y=m, sr=sr, hop_length=HOP); tem = []
    for a, b in zip(SST, SST[1:]):
        seg = o[int(a*sr/HOP):int(b*sr/HOP)]; seg = seg - seg.mean(); ac = np.correlate(seg, seg, 'full')[len(seg)-1:]
        lag = np.arange(len(ac))*HOP/sr; k = (lag > 60/135) & (lag < 60/95); tem.append(60/lag[k][np.argmax(ac[k])])
    print(f.split('/')[-1])
    print('  RMS  ', ' '.join(f'{s}:{rms(m,sr,a,b):.1f}' for s,a,b in zip(SH,SST,SST[1:])))
    print('  tempo', ' '.join(f'{s}:{t:.1f}' for s,t in zip(SH,tem)))
    print('  multi build: pre {:.1f} | land1-2 {:.1f} | land2-3 {:.1f} | peak hold (beats 45-46) {:.1f}'.format(
        rms(m,sr,30.422,31.657), rms(m,sr,31.657,32.453), rms(m,sr,32.453,33.25), rms(m,sr,33.25,33.78)))
    print('  transition: last 1 s multi {:.1f} | first 1 s CTA {:.1f} | CTA 2nd s {:.1f} | last 10 ms {:.1f}'.format(
        rms(m,sr,33.322,34.322), rms(m,sr,34.322,35.322), rms(m,sr,35.322,36.322), rms(m,sr,39.99,40)))
