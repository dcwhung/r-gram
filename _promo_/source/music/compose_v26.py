#!/usr/bin/env python3
"""Original 40 s score candidates for the R Gram promo (v26).

  A  warm city-pop / lo-fi soul  — Rhodes-style FM electric piano, round bass, swung lo-fi drums, vinyl crackle
  B  upbeat acoustic indie-folk  — strummed steel-string guitar, stomps, hand claps, tambourine, glockenspiel, whistle
  C  Cantopop-band soft-rock lift — piano, clean electric guitar, bass, drums, strings pad, sustained lead guitar

All chords, melodies, riffs and grooves are written for this promo. Every shot cut of the picture lands on beat 1
(piecewise tempo map anchored to the shot starts). Usage: python3 compose_v26.py <A|B|C> <out.wav>
"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
import soundfile as sf

# ======================================================================= global constants
SR = 48000
DURATION_S = 40.0
N_SAMPLES = int(SR * DURATION_S)
PEAK_DBFS = -1.0
FADE_IN_S = 0.01
FADE_OUT_S = 1.4
FADE_OUT_CURVE = 1.6
MASTER_HPF_HZ = 30
MASTER_DRIVE = 1.25
A2_MASTER_DRIVE = 2.0  # A2 has sharper transients (real kit, guitar stabs): softer peaks for AAC headroom
A2_LIMIT_DB = 3.0      # transparent look-ahead peak reduction so the delivery limiter + AAC have headroom
LIMIT_LOOKAHEAD_S = 0.005
LIMIT_RELEASE_S = 0.08
A4_HZ, A4_MIDI, SEMITONES = 440.0, 69, 12
OCTAVE = 12

SHOTS = ('logo', 'stack', 'dial', 'needle', 'arc', 'booklet', 'mv', 'fav', 'duo', 'multi', 'cta', 'end')
SHOT_START_S = (0.0, 2.5, 5.678, 9.356, 12.533, 15.711, 18.889, 22.067, 25.244, 30.422, 34.322, 37.5, DURATION_S)
TAPS_S = (5.98, 9.68, 16.51, 19.34, 23.07)
TAP_LEVEL = 0.05

# ======================================================================= tempo map
class Timeline:
    """Beats ↔ seconds; each shot is an integer number of beats so every cut sits on a beat 1."""

    def __init__(self, beats_per_shot):
        self.beats = dict(zip(SHOTS, beats_per_shot))
        self.shot_beat = np.concatenate([[0], np.cumsum(beats_per_shot)]).astype(float)
        self.start = dict(zip(SHOTS, self.shot_beat[:-1]))

    def t(self, beat):
        return float(np.interp(beat, self.shot_beat, SHOT_START_S))

    def span(self, beat, length):
        return self.t(beat + length) - self.t(beat)

    def bpm(self, shot):
        i = SHOTS.index(shot)
        return 60 * self.beats[shot] / (SHOT_START_S[i + 1] - SHOT_START_S[i])


# ======================================================================= dsp helpers
def midi_hz(m):
    return A4_HZ * 2 ** ((m - A4_MIDI) / SEMITONES)


def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def times(n):
    return np.arange(n) / SR


def attack_release(n, n_on, attack_s, release_shape=2.0):
    """Linear attack, hold, then a curved release from n_on to n."""
    e = np.ones(n)
    a = max(int(attack_s * SR), 1)
    e[:a] = np.linspace(0, 1, a)
    if n > n_on:
        e[n_on:] *= np.linspace(1, 0, n - n_on) ** release_shape
    return e


def noise(rng, n):
    return rng.uniform(-1, 1, n)


def db_to_gain(db):
    return 10 ** (db / 20)


# ======================================================================= mixer
class Mix:
    def __init__(self, seed):
        self.rng = np.random.default_rng(seed)
        self.buses = {}

    def add(self, bus, t_s, sig):
        a = int(round(t_s * SR))
        if a >= N_SAMPLES or a < 0 or len(sig) == 0:
            return
        x = self.buses.setdefault(bus, np.zeros(N_SAMPLES))
        sig = sig[:N_SAMPLES - a]
        x[a:a + len(sig)] += sig


def pan_gains(p):
    """Constant-power pan, p in [-1, 1] (scalar or per-sample array)."""
    ang = (np.asarray(p) + 1) * np.pi / 4
    return np.cos(ang) * np.sqrt(2), np.sin(ang) * np.sqrt(2)


def reverb_ir(seconds, decay_per_s, tone_hz, seed, predelay_s):
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    ir = lp(r.uniform(-1, 1, n), tone_hz, 1) * np.exp(-times(n) * decay_per_s)
    return np.concatenate([np.zeros(int(predelay_s * SR)), ir])


REVERB_IR_LEVEL = 0.03
HAAS_DELAY_S = 0.016


def mixdown(mix, bus_cfg, reverb_cfg):
    """bus_cfg: name -> (gain, pan, reverb_send, haas_double). Returns stereo (2, N)."""
    left, right, send = np.zeros(N_SAMPLES), np.zeros(N_SAMPLES), np.zeros(N_SAMPLES)
    for name, x in mix.buses.items():
        gain, pan, rev, double = bus_cfg[name]
        x = x * gain
        gl, gr = pan_gains(pan(x) if callable(pan) else pan)
        left += x * gl
        right += x * gr
        if double:
            right += np.roll(x, int(HAAS_DELAY_S * SR)) * double
        send += x * rev
    seconds, decay, tone, predelay = reverb_cfg
    left += fftconvolve(send, reverb_ir(seconds, decay, tone, 11, predelay))[:N_SAMPLES] * REVERB_IR_LEVEL
    right += fftconvolve(send, reverb_ir(seconds, decay, tone, 12, predelay))[:N_SAMPLES] * REVERB_IR_LEVEL
    return np.stack([left, right])


def master(st, drive=MASTER_DRIVE):
    st = hp(st, MASTER_HPF_HZ, 2)
    return np.tanh(st / np.abs(st).max() * drive) / np.tanh(drive)


def peak_limit(st, reduction_db):
    """Look-ahead peak limiter: pull the loudest peaks down by reduction_db with a smooth gain curve."""
    look = int(LIMIT_LOOKAHEAD_S * SR)
    level = maximum_filter1d(np.abs(st).max(axis=0), 2 * look + 1)
    ceiling = level.max() * db_to_gain(-reduction_db)
    gain = np.minimum(1.0, ceiling / np.maximum(level, 1e-9))
    gain = minimum_filter1d(gain, int(LIMIT_RELEASE_S * SR))
    return st * uniform_filter1d(gain, 2 * look + 1)


def finish(st):
    """Fade in/out (ring-out reaches silence at DURATION_S), then normalise to PEAK_DBFS."""
    t = times(N_SAMPLES)
    st = st * np.clip(t / FADE_IN_S, 0, 1) * np.clip((DURATION_S - t) / FADE_OUT_S, 0, 1) ** FADE_OUT_CURVE
    return st * db_to_gain(PEAK_DBFS) / np.abs(st).max()


# ======================================================================= instruments: keys
EP_RELEASE_S = 0.3
EP_MOD_INDEX = 1.4
EP_MOD_DECAY = 2.5
EP_TINE_RATIO = 7.0
EP_TINE_LEVEL = 0.12
EP_TINE_DECAY = 30.0
EP_BASE_DECAY = 0.7
EP_DECAY_PER_KHZ = 3.0


def rhodes(m, dur, vel):
    """FM electric piano: 1:1 modulator whose index follows velocity and decays, plus a short tine."""
    f = midi_hz(m)
    n = int((dur + EP_RELEASE_S) * SR)
    t = times(n)
    index = EP_MOD_INDEX * (0.4 + vel) * np.exp(-t * EP_MOD_DECAY)
    body = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = EP_TINE_LEVEL * vel * np.sin(2 * np.pi * f * EP_TINE_RATIO * t) * np.exp(-t * EP_TINE_DECAY)
    amp = np.exp(-t * (EP_BASE_DECAY + EP_DECAY_PER_KHZ * f / 1000))
    return (body + tine) * amp * attack_release(n, int(dur * SR), 0.002) * vel


PIANO_PARTIALS = 10
PIANO_INHARMONICITY = 0.0004
PIANO_DETUNE_CENTS = 0.8
PIANO_RELEASE_S = 0.25


def piano(m, dur, vel, rng):
    """Additive piano: inharmonic partials, two detuned strings, brightness by velocity, hammer noise."""
    f = midi_hz(m)
    n = int((dur + PIANO_RELEASE_S) * SR)
    t = times(n)
    sig = np.zeros(n)
    for k in range(1, PIANO_PARTIALS + 1):
        fk = f * k * np.sqrt(1 + PIANO_INHARMONICITY * k * k)
        amp = (0.5 + vel) ** (k / 3) / k ** 1.2
        decay = (0.5 + 0.35 * k) * (f / 262) ** 0.4
        for cents in (-PIANO_DETUNE_CENTS, PIANO_DETUNE_CENTS):
            sig += amp * np.sin(2 * np.pi * fk * 2 ** (cents / 1200) * t) * (
                0.6 * np.exp(-t * decay * 3) + 0.4 * np.exp(-t * decay * 0.5))
    sig += 0.04 * bp(noise(rng, n), 1500, 6000) * np.exp(-t * 120)
    return sig / PIANO_PARTIALS * attack_release(n, int(dur * SR), 0.0015) * vel


def pad(ms, dur, rng, cutoff_hz=1800, attack_s=0.5):
    """Detuned-saw string pad (5 voices per note)."""
    n = int((dur + 0.6) * SR)
    t = times(n)
    sig = np.zeros(n)
    for m in ms:
        for det in (-0.1, -0.05, 0, 0.05, 0.1):
            ph = t * midi_hz(m + det) + rng.uniform()
            sig += 2 * (ph % 1) - 1
    sig = lp(sig / (5 * len(ms)), cutoff_hz, 2)
    e = attack_release(n, int(dur * SR), attack_s, 1.5)
    return sig * e


# ======================================================================= instruments: strings (Karplus–Strong)
KS_MIN_FRAC = 0.1


def ks_string(m, dur, vel, rng, t60_s=2.5, bright=0.5, pick_pos=0.2):
    """Karplus–Strong string with a first-order allpass for exact tuning, run as one IIR filter."""
    f = midi_hz(m)
    delay = SR / f
    p = int(np.floor(delay - 0.5 - KS_MIN_FRAC))
    d = delay - p - 0.5
    c = (1 - d) / (1 + d)
    g = 10 ** (-3 * delay / SR / t60_s)
    a = np.zeros(p + 3)
    a[0], a[1] = 1.0, c
    a[p:p + 3] -= 0.5 * g * np.array([c, 1 + c, 1])
    n = int((dur + 0.05) * SR)
    exc = lp(noise(rng, p), 1200 + 7000 * bright, 1)
    exc = exc - np.roll(exc, max(int(pick_pos * p), 1))
    x = np.zeros(n)
    x[:p] = exc
    y = lfilter([1.0, c], a, x)
    return y * attack_release(n, int(dur * SR), 0.0005, 1.0) * vel


STRUM_STRING_GAP_S = 0.011
UP_STROKE_STRINGS = 4


def strum(voicing, dur, vel, down, rng, t60_s=1.6, bright=0.45):
    """One strum: strings in order (low→high down, high→low up), up strokes lighter and on top strings."""
    strings = list(voicing) if down else list(voicing[-UP_STROKE_STRINGS:])[::-1]
    gap = STRUM_STRING_GAP_S if down else STRUM_STRING_GAP_S * 0.7
    n = int((dur + gap * len(strings) + 0.06) * SR)
    out = np.zeros(n)
    for i, m in enumerate(strings):
        v = vel * (1.0 if down else 0.65) * rng.uniform(0.85, 1.0)
        s = ks_string(m, dur, v, rng, t60_s, bright + (0 if down else 0.15))
        a = int(i * gap * SR)
        out[a:a + len(s)] += s[:n - a]
    return out


# ======================================================================= instruments: bass + leads
def round_bass(m, dur, vel, cutoff_hz=750):
    f = midi_hz(m)
    n = int((dur + 0.05) * SR)
    t = times(n)
    sig = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
    sig = lp(np.tanh(1.4 * sig), cutoff_hz, 2)
    env = (0.55 + 0.45 * np.exp(-t * 6)) * attack_release(n, int(dur * SR), 0.004)
    return sig * env * vel


def synth_lead(m, dur, vel, prev=None, cutoff_hz=2600, drive=1.2):
    """Soft sung lead: triangle + saw, short glide from the previous note, delayed vibrato."""
    n = int((dur + 0.12) * SR)
    t = times(n)
    f0 = midi_hz(m)
    fs = midi_hz(prev) if prev else f0
    f = fs + (f0 - fs) * np.minimum(t / 0.05, 1)
    vib = 1 + 0.0055 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.15) / 0.25, 0, 1)
    ph = np.cumsum(f * vib) / SR
    saw = 2 * (ph % 1) - 1
    tri = 2 * np.abs(saw) - 1
    sig = lp(np.tanh(drive * (0.45 * saw + 0.8 * tri)), cutoff_hz, 2)
    return sig * attack_release(n, int(dur * SR), 0.025) * vel


def lead_guitar(m, dur, vel, prev=None):
    """Sustained, lightly overdriven lead guitar with vibrato (for the C peak)."""
    sig = synth_lead(m, dur, 1.0, prev, cutoff_hz=4200, drive=3.0)
    return bp(sig, 250, 4000) * vel


GLOCK_RATIOS = (1.0, 2.76, 5.40, 8.93)
GLOCK_AMPS = (1.0, 0.45, 0.22, 0.1)
GLOCK_DECAYS = (1.8, 4.0, 8.0, 12.0)


def glock(m, vel):
    n = int(1.8 * SR)
    t = times(n)
    f = midi_hz(m)
    sig = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in zip(GLOCK_RATIOS, GLOCK_AMPS, GLOCK_DECAYS))
    return sig * np.minimum(t / 0.0008, 1) * vel


def whistle(m, dur, vel, rng):
    """Whistle: pure tone with a small upward scoop, delayed vibrato and breath noise."""
    n = int((dur + 0.08) * SR)
    t = times(n)
    f = midi_hz(m) * (1 - 0.025 * np.exp(-t * 25))
    vib = 1 + 0.007 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.2, 0, 1)
    ph = np.cumsum(f * vib) / SR
    tone = np.sin(2 * np.pi * ph) + 0.04 * np.sin(4 * np.pi * ph)
    breath = 0.06 * bp(noise(rng, n), midi_hz(m) * 0.8, min(midi_hz(m) * 1.4, 18000))
    return (tone + breath) * attack_release(n, int(dur * SR), 0.035) * vel


# ======================================================================= instruments: percussion
def kick(vel, rng, f_hi=110, f_lo=48, decay=9):
    n = int(0.35 * SR)
    t = times(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t * 30)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay)
    return vel * (body + 0.12 * hp(noise(rng, n), 2500) * np.exp(-t * 250))


def snare(vel, rng, tone_hz=185, snappy=1.0, decay=15):
    n = int(0.3 * SR)
    t = times(n)
    tone = 0.6 * np.sin(2 * np.pi * tone_hz * t) * np.exp(-t * 25)
    wires = snappy * bp(noise(rng, n), 1100, 8000) * np.exp(-t * decay)
    return vel * (tone + wires)


def rim(vel, rng):
    n = int(0.08 * SR)
    t = times(n)
    return vel * (0.7 * np.sin(2 * np.pi * 420 * t) + bp(noise(rng, n), 1500, 4000)) * np.exp(-t * 70)


def hat(vel, rng, open_=False):
    n = int((0.3 if open_ else 0.05) * SR)
    t = times(n)
    return vel * hp(noise(rng, n), 7000, 2) * np.exp(-t * (9 if open_ else 75))


def crash(vel, rng, seconds=2.4):
    n = int(seconds * SR)
    t = times(n)
    return vel * hp(noise(rng, n), 3000, 2) * np.exp(-t * 1.6)


def tom(m, vel):
    n = int(0.4 * SR)
    t = times(n)
    f = midi_hz(m) * (1 + 0.4 * np.exp(-t * 25))
    return vel * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)


CLAP_BURSTS_S = (0.0, 0.008, 0.016, 0.024)


def clap(vel, rng):
    n = int(0.3 * SR)
    t = times(n)
    src = bp(noise(rng, n), 900, 2800)
    env = np.exp(-np.maximum(t - CLAP_BURSTS_S[-1], 0) * 18) * 0.6
    for b in CLAP_BURSTS_S:
        env = np.maximum(env, np.where(t >= b, np.exp(-(t - b) * 300), 0))
    return vel * src * env


def stomp(vel, rng):
    n = int(0.4 * SR)
    t = times(n)
    f = 52 * (1 + 1.2 * np.exp(-t * 35))
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
    wood = bp(noise(rng, n), 90, 450) * np.exp(-t * 22)
    return vel * (thump + 0.8 * wood)


def tambourine(vel, rng):
    n = int(0.18 * SR)
    t = times(n)
    jingle = bp(noise(rng, n), 5500, 11000) * (np.exp(-t * 30) + 0.5 * np.where(t > 0.012, np.exp(-(t - 0.012) * 40), 0))
    return vel * jingle


def shaker(vel, rng):
    n = int(0.09 * SR)
    t = times(n)
    return vel * bp(noise(rng, n), 4000, 9000) * np.minimum(t / 0.012, 1) * np.exp(-t * 45)


def swell(dur, rng):
    n = int(dur * SR)
    return hp(noise(rng, n), 2500, 2) * (times(n) / dur) ** 3


def tick(rng):
    n = int(0.04 * SR)
    t = times(n)
    return (np.sin(2 * np.pi * 2200 * t) + 0.3 * bp(noise(rng, n), 3000, 8000)) * np.exp(-t * 110)


CRACKLE_RATE_HZ = 28
HISS_LEVEL = 0.012


def vinyl_noise(rng, max_click=None):
    """Sparse crackle clicks + low hiss + gentle rumble, whole duration. max_click caps rare very loud clicks."""
    hits = rng.random(N_SAMPLES) < CRACKLE_RATE_HZ / SR
    amp = rng.exponential(1, N_SAMPLES)
    if max_click is not None:
        amp = np.minimum(amp, max_click)
    clicks = hits * amp * rng.choice([-1, 1], N_SAMPLES)
    crackle = bp(clicks, 900, 7000)
    hiss = HISS_LEVEL * bp(noise(rng, N_SAMPLES), 400, 5000)
    rumble = 0.02 * lp(noise(rng, N_SAMPLES), 40)
    return crackle + hiss + rumble


# ======================================================================= arrangement helpers
def chord_spans(tl, prog, shot):
    """Yield (chord_name, start_beat, length_beats) for a shot's progression."""
    b = tl.start[shot]
    for name, length in prog[shot]:
        yield name, b, length
        b += length


def play_melody(mix, tl, bus, notes, shot, voice, level, transpose=0, legato=0.95):
    prev = None
    for off, length, m in notes.get(shot, ()):
        b = tl.start[shot] + off
        mix.add(bus, tl.t(b), voice(m + transpose, tl.span(b, length) * legato, level, prev))
        prev = m + transpose


def taps(mix):
    for s in TAPS_S:
        mix.add('tick', s, TAP_LEVEL * tick(mix.rng))


def humanize(mix, t_s, amount_s=0.004):
    return t_s + mix.rng.uniform(-amount_s, amount_s)


def steps(start, length, step):
    return np.arange(start, start + length - 1e-6, step)


# ======================================================================= CANDIDATE A — city-pop / lo-fi soul (F major)
A_BEATS = (5, 6, 7, 6, 6, 6, 6, 6, 10, 8, 6, 5)
A_SWING = 0.17  # fraction of a beat the off-16ths are delayed (lazy lo-fi swing)
A_CHORDS = {  # name: (bass MIDI, EP voicing)
    'Bbmaj9': (46, [57, 60, 62, 65]), 'Am7': (45, [55, 60, 64, 67]), 'Gm9': (43, [58, 62, 65, 69]),
    'C13sus': (36, [58, 62, 65, 69]), 'C9': (36, [58, 62, 64, 67]), 'Fmaj9': (41, [57, 60, 64, 67]),
    'Dm9': (38, [53, 57, 60, 64]), 'A7b13': (45, [55, 61, 65, 69]), 'G9': (43, [53, 57, 59, 62]),
}
A_PROG = {
    'logo': [('Bbmaj9', 5)], 'stack': [('Bbmaj9', 3), ('Am7', 3)], 'dial': [('Gm9', 4), ('C13sus', 3)],
    'needle': [('Fmaj9', 3), ('Dm9', 3)], 'arc': [('Gm9', 3), ('C9', 3)], 'booklet': [('Am7', 3), ('Dm9', 3)],
    'mv': [('Bbmaj9', 3), ('A7b13', 3)], 'fav': [('Dm9', 3), ('G9', 3)],
    'duo': [('Bbmaj9', 4), ('Am7', 2), ('Gm9', 2), ('C13sus', 2)],
    'multi': [('Fmaj9', 2), ('Am7', 2), ('Bbmaj9', 2), ('C9', 2)], 'cta': [('Bbmaj9', 3), ('C13sus', 3)],
    'end': [('Fmaj9', 5)],
}
A_LEAD = {
    'needle': [(1.5, .5, 72), (2, .5, 74), (2.5, 1, 77), (4, .5, 76), (4.5, 1.5, 74)],
    'arc': [(0, .5, 74), (.5, .5, 77), (1, 1.5, 79), (2.5, .5, 77), (3, 1, 76), (4, .5, 74), (4.5, 1.5, 72)],
    'booklet': [(.5, .5, 72), (1, .5, 74), (1.5, 1, 76), (2.5, .5, 79), (3, 1.5, 77), (4.5, .5, 76), (5, 1, 74)],
    'mv': [(0, 1, 74), (1, .5, 77), (1.5, .5, 81), (2, 1, 79), (3, .5, 76), (3.5, .5, 73), (4, 2, 76)],
    'fav': [(0, .5, 81), (.5, .5, 79), (1, .5, 77), (1.5, 1.5, 76), (3, .5, 74), (3.5, .5, 71), (4, 2, 74)],
    'duo': [(0, 2, 77), (2, 1, 76), (3, 1, 72), (4, 2, 76), (6, 2, 74), (8, 2, 72)],
    'multi': [(0, .5, 81), (.5, .5, 79), (1, 1, 81), (2, .5, 84), (2.5, .5, 81), (3, 1, 79), (4, .5, 77),
              (4.5, .5, 79), (5, 1, 81), (6, 1, 79), (7, .5, 76), (7.5, .5, 79)],
    'cta': [(0, 1.5, 77), (1.5, 1.5, 74), (3, 3, 72)],
}
A_LEVEL = {'logo': .5, 'stack': .55, 'dial': .62, 'needle': .78, 'arc': .78, 'booklet': .8, 'mv': .8, 'fav': .82,
           'duo': .68, 'multi': 1.0, 'cta': .55, 'end': .55}
A_GROOVE = {'logo': 'none', 'stack': 'none', 'dial': 'hats', 'needle': 'full', 'arc': 'full', 'booklet': 'full',
            'mv': 'full', 'fav': 'full', 'duo': 'half', 'multi': 'peak', 'cta': 'light', 'end': 'none'}
A_COMP_CELLS = ([(0.0, 0.7, 1.0), (1.25, 0.25, 0.55), (1.5, 0.45, 0.8)],
                [(0.5, 0.4, 0.75), (1.0, 0.6, 0.9), (1.75, 0.25, 0.55)])  # (beat in 2-beat cell, length, vel)


def swing(beat, amount):
    """Delay off-sixteenths (x.25, x.75) by `amount` beats."""
    sixteenth = round((beat % 1) * 4)
    return beat + (amount * 0.25 if sixteenth % 2 == 1 else 0)


def a_ep_comp(mix, tl, shot, lv):
    sparse = shot in ('logo', 'stack', 'end')
    for name, b0, length in chord_spans(tl, A_PROG, shot):
        voicing = A_CHORDS[name][1]
        hits = [(0, length, 1.0)] if sparse else [
            (c * 2 + off, ln, v) for c in range(int(np.ceil(length / 2)))
            for off, ln, v in A_COMP_CELLS[c % 2] if c * 2 + off < length]
        for off, ln, v in hits:
            t0 = tl.t(swing(b0 + off, A_SWING))
            for i, m in enumerate(voicing):
                mix.add('ep', t0 + i * (0.012 if sparse else 0.003), rhodes(m, tl.span(b0 + off, ln), 0.32 * v * lv))
        if shot in ('multi', 'duo'):
            mix.add('pad', tl.t(b0), pad([m + OCTAVE for m in voicing[1:]], tl.span(b0, length), mix.rng, 2200) * 0.12 * lv)


def a_bass(mix, tl, shot, lv):
    groove = A_GROOVE[shot]
    for name, b0, length in chord_spans(tl, A_PROG, shot):
        root = A_CHORDS[name][0]
        if shot == 'logo':
            continue
        if groove in ('none', 'hats', 'light', 'half'):
            for b in steps(b0, length, 2):
                mix.add('bass', tl.t(b), round_bass(root, tl.span(b, min(2, b0 + length - b)) * 0.92, 0.6 * lv))
            continue
        for b in steps(b0, length, 2):
            line = [(0, .75, root), (.75, .25, root), (1.5, .5, root + (OCTAVE if (b - b0) % 4 == 0 else 7))]
            for off, ln, m in line:
                if b + off < b0 + length:
                    mix.add('bass', tl.t(swing(b + off, A_SWING)), round_bass(m, tl.span(b + off, ln) * 0.9, 0.62 * lv))


def a_drum_cell(mix, tl, b, cell, lv, groove):
    rng = mix.rng
    kicks = (0, 0.75) if cell % 2 == 0 else (0.5,)
    if groove in ('full', 'peak'):
        for k in kicks:
            mix.add('drums', tl.t(swing(b + k, A_SWING)), kick(0.75 * lv, rng, 95, 50, 11))
        mix.add('drums', tl.t(b + 1), snare(0.55 * lv, rng, 200, 0.8, 18))
        mix.add('drums', tl.t(swing(b + 1.75, A_SWING)), snare(0.12 * lv, rng, 200, 0.8, 25))
        if groove == 'peak':
            mix.add('perc', tl.t(b + 1), clap(0.35 * lv, rng))
            mix.add('drums', tl.t(b + 0.5), hat(0.18 * lv, rng, open_=True))
    if groove == 'light':
        mix.add('drums', tl.t(b + 1), rim(0.35 * lv, rng))
    for s in np.arange(0, 2, 0.25):
        accent = 1.0 if s % 0.5 == 0 else 0.55
        mix.add('drums', humanize(mix, tl.t(swing(b + s, A_SWING))), hat(0.2 * accent * lv, rng))


def a_drums_half(mix, tl, shot, lv):
    b0, length = tl.start[shot], tl.beats[shot]
    for bar in steps(b0, length, 4):
        mix.add('drums', tl.t(bar), kick(0.75 * lv, mix.rng, 95, 50, 11))
        if bar + 2.5 < b0 + length:
            mix.add('drums', tl.t(swing(bar + 2.5, A_SWING)), kick(0.5 * lv, mix.rng, 95, 50, 11))
        if bar + 2 < b0 + length:
            mix.add('drums', tl.t(bar + 2), snare(0.55 * lv, mix.rng, 200, 0.8, 16))
        for s in steps(bar, min(4, b0 + length - bar), 0.5):
            mix.add('drums', tl.t(swing(s, A_SWING)), hat(0.16 * lv, mix.rng))


def a_drums(mix, tl, shot, lv):
    groove = A_GROOVE[shot]
    if groove == 'none':
        return
    if groove == 'half':
        a_drums_half(mix, tl, shot, lv)
        return
    b0, length = tl.start[shot], tl.beats[shot]
    for i, b in enumerate(steps(b0, length, 2)):
        if b + 2 <= b0 + length:
            a_drum_cell(mix, tl, b, i, lv, groove if groove != 'hats' else 'hats')
    if length % 2:  # odd pickup beat (dial): snare fill into the needle drop
        for k, s in enumerate(np.arange(0, 1, 0.25)):
            mix.add('drums', tl.t(b0 + length - 1 + s), snare((0.2 + 0.1 * k) * lv, mix.rng, 200, 0.8, 20))


def a_hits(mix, tl):
    rng = mix.rng
    mix.add('fx', tl.t(tl.start['needle']) - 1.2, 0.25 * swell(1.2, rng))
    mix.add('drums', tl.t(tl.start['needle']), crash(0.3, rng))
    mix.add('drums', tl.t(tl.start['multi']), crash(0.35, rng))
    mix.add('fx', tl.t(tl.start['multi']) - 1.0, 0.25 * swell(1.0, rng))
    end = tl.start['end']
    mix.add('drums', tl.t(end), kick(0.85, rng, 95, 50, 8))
    mix.add('drums', tl.t(end), crash(0.25, rng, 2.5))
    root = A_CHORDS['Fmaj9'][0]
    mix.add('bass', tl.t(end), round_bass(root, 2.0, 0.6))
    mix.add('ep', tl.t(end) + 0.25, rhodes(81, 1.6, 0.18))  # final high A on the logo


SPIN_DOWN_S = 1.3
SPIN_END_SPEED = 0.45


def spin_down(st):
    """Turntable power-off on the tail: playback speed eases from 1 to SPIN_END_SPEED."""
    n_tail = int(SPIN_DOWN_S * SR)
    a = N_SAMPLES - n_tail
    u = np.arange(n_tail) / n_tail
    speed = 1 - (1 - SPIN_END_SPEED) * u ** 2
    src = a + np.cumsum(speed)
    for ch in range(st.shape[0]):
        st[ch, a:] = np.interp(src, np.arange(N_SAMPLES), st[ch])
    return st


def tremolo_pan(rate_hz, depth):
    return lambda x: depth * np.sin(2 * np.pi * rate_hz * times(len(x)))


def compose_a():
    tl = Timeline(A_BEATS)
    mix = Mix(95)
    for shot in SHOTS:
        lv = A_LEVEL[shot]
        a_ep_comp(mix, tl, shot, lv)
        a_bass(mix, tl, shot, lv)
        a_drums(mix, tl, shot, lv)
        play_melody(mix, tl, 'lead', A_LEAD, shot, lambda m, d, v, p: synth_lead(m, d, v, p, 2200), 0.32 * lv)
        if shot == 'multi':
            play_melody(mix, tl, 'lead2', A_LEAD, shot, lambda m, d, v, p: rhodes(m, d, v), 0.25 * lv, OCTAVE)
    a_hits(mix, tl)
    mix.buses['vinyl'] = vinyl_noise(mix.rng)
    taps(mix)
    mix.buses['drums'] = np.tanh(1.6 * lp(mix.buses['drums'], 7500, 2)) / 1.6
    buses = {'ep': (.55, tremolo_pan(3.2, .35), .25, 0), 'pad': (.4, 0, .4, .5), 'bass': (.7, 0, 0, 0),
             'drums': (.75, 0, .06, 0), 'perc': (.4, .2, .1, 0), 'lead': (.42, -.1, .3, 0), 'lead2': (.3, .25, .3, 0),
             'fx': (.4, 0, .2, 0), 'vinyl': (.09, 0, 0, .8), 'tick': (.6, 0, .1, 0)}
    st = master(lp(mixdown(mix, buses, (1.5, 3.5, 5000, 0.02)), 11000, 2))
    return finish(spin_down(st)), tl


# ======================================================================= CANDIDATE B — acoustic indie-folk (G major)
B_BEATS = (6, 8, 9, 8, 8, 8, 8, 8, 12, 10, 8, 6)
B_VOICINGS = {  # steel-string guitar shapes, low → high
    'G': [43, 47, 50, 55, 59, 67], 'Cadd9': [48, 52, 55, 62, 67], 'D/F#': [42, 50, 57, 62, 66],
    'D': [50, 57, 62, 66], 'Dsus4': [50, 57, 62, 67], 'Em7': [40, 47, 52, 55, 62, 67],
    'G/B': [47, 50, 55, 59, 67], 'C': [48, 52, 55, 60, 64],
}
B_BASS = {'G': 43, 'Cadd9': 36, 'D/F#': 42, 'D': 38, 'Dsus4': 38, 'Em7': 40, 'G/B': 35, 'C': 36}
B_PROG = {
    'logo': [('G', 6)], 'stack': [('G', 4), ('Cadd9', 4)], 'dial': [('Em7', 4), ('Dsus4', 2), ('D', 3)],
    'needle': [('G', 4), ('D/F#', 4)], 'arc': [('Em7', 4), ('Cadd9', 4)], 'booklet': [('G', 4), ('D', 4)],
    'mv': [('Cadd9', 4), ('Em7', 2), ('D', 2)], 'fav': [('G/B', 4), ('C', 4)],
    'duo': [('Em7', 4), ('Cadd9', 4), ('Dsus4', 2), ('D', 2)],
    'multi': [('G', 4), ('D/F#', 2), ('Em7', 2), ('Cadd9', 2)], 'cta': [('Cadd9', 4), ('Dsus4', 4)], 'end': [('G', 6)],
}
B_STRUM_BAR = ((0, True, 1.0), (1, True, .8), (1.5, False, .7), (2.5, False, .75), (3, True, .85), (3.5, False, .7))
B_GLOCK = {
    'logo': [(2, .5, 74), (2.5, .5, 79), (3, 1.5, 83)],
    'needle': [(0, .5, 74), (.5, .5, 79), (1, 1, 83), (2, .5, 81), (2.5, .5, 79), (3, 1, 74), (4, .5, 76),
               (4.5, .5, 78), (5, 1, 81), (6, 2, 78)],
    'arc': [(0, .5, 79), (.5, .5, 83), (1, 1, 86), (2, 1, 83), (3, 1, 79), (4, .5, 76), (4.5, .5, 79), (5, 1, 84),
            (6, 1, 83), (7, 1, 79)],
    'booklet': [(0, 1, 83), (1, .5, 81), (1.5, .5, 79), (2, 1, 81), (3, 1, 74), (4, .5, 78), (4.5, .5, 81),
                (5, 1, 86), (6, 2, 81)],
    'mv': [(0, .5, 84), (.5, .5, 83), (1, 1, 79), (2, 1, 76), (3, 1, 79), (4, 1, 83), (5, 1, 79), (6, 1, 81), (7, 1, 78)],
    'fav': [(0, 1, 83), (1, 1, 86), (2, .5, 88), (2.5, .5, 86), (3, 1, 83), (4, 1, 84), (5, .5, 83), (5.5, .5, 79),
            (6, 2, 76)],
    'multi': [(0, .5, 86), (.5, .5, 83), (1, 1, 86), (2, 1, 88), (3, 1, 86), (4, 1, 83), (5, 1, 81), (6, .5, 79),
              (6.5, .5, 81), (7, 1, 83), (8, 2, 79)],
    'cta': [(0, 2, 79), (2, 2, 83), (4, 2, 81), (6, 2, 78)],
    'end': [(0, .5, 79), (.5, .5, 83), (1, 3, 86)],
}
B_WHISTLE = {
    'duo': [(0, 3, 79), (3, 1, 83), (4, 2, 84), (6, 2, 79), (8, 2, 81), (10, 2, 78)],
    'multi': B_GLOCK['multi'],
}
B_LEVEL = {'logo': .42, 'stack': .75, 'dial': .72, 'needle': .86, 'arc': .86, 'booklet': .87, 'mv': .88, 'fav': .9,
           'duo': .74, 'multi': 1.0, 'cta': .58, 'end': .8}
B_GROOVE = {'logo': 'none', 'stack': 'quarters', 'dial': 'claps', 'needle': 'full', 'arc': 'full', 'booklet': 'full',
            'mv': 'full', 'fav': 'full+', 'duo': 'half', 'multi': 'peak', 'cta': 'light', 'end': 'none'}


def b_strums(mix, tl, shot, lv):
    groove = B_GROOVE[shot]
    for name, b0, length in chord_spans(tl, B_PROG, shot):
        v = B_VOICINGS[name]
        if groove == 'none':
            pattern = [(0, True, 1.0)]
        elif groove in ('quarters', 'half'):
            pattern = [(x, True, .9) for x in range(4)] if groove == 'quarters' else [(0, True, 1.), (2, True, .8)]
        else:
            pattern = B_STRUM_BAR
        for bar in steps(b0, length, 4):
            for off, down, vel in pattern:
                b = bar + off
                if b >= b0 + length - 1e-6:
                    continue
                ln = tl.span(b, min(0.5 if groove not in ('none', 'quarters', 'half') else 2, b0 + length - b))
                ring = 2.5 if groove == 'none' else 1.4
                sig = strum(v, ln + (1.5 if groove == 'none' else 0), 0.3 * vel * lv, down, mix.rng, ring)
                mix.add('gtr', humanize(mix, tl.t(b)), sig)
                if groove == 'peak':
                    mix.add('gtr2', humanize(mix, tl.t(b), 0.008), strum(v, ln, 0.22 * vel * lv, down, mix.rng, ring, 0.6))


def b_bass(mix, tl, shot, lv):
    if B_GROOVE[shot] in ('none', 'quarters', 'claps'):
        return
    step = 2 if B_GROOVE[shot] != 'half' else 4
    for name, b0, length in chord_spans(tl, B_PROG, shot):
        root = B_BASS[name]
        for k, b in enumerate(steps(b0, length, step)):
            m = root if k % 2 == 0 else root + 7
            mix.add('bass', tl.t(b), round_bass(m, tl.span(b, min(step, b0 + length - b)) * 0.8, 0.55 * lv, 900))


def b_beat(mix, tl, b, pos, lv, groove):
    """One beat of the folk kit; pos = beat index inside a 4-beat bar."""
    rng = mix.rng
    if groove in ('full', 'full+', 'peak') and (pos % 2 == 0 or groove == 'peak'):
        mix.add('stomp', humanize(mix, tl.t(b)), stomp((0.8 if pos % 2 == 0 else 0.55) * lv, rng))
    if groove in ('claps', 'full', 'full+', 'peak', 'light') and pos % 2 == 1:
        for bus, dt in (('clapL', -0.006), ('clapR', 0.005), ('clapC', 0)):
            mix.add(bus, tl.t(b) + dt, clap((0.5 if groove != 'light' else 0.3) * lv, rng))
    if groove in ('full', 'full+', 'peak'):
        for s in (0, 0.5):
            mix.add('tamb', humanize(mix, tl.t(b + s)), tambourine((0.3 if s else 0.45) * lv, rng))
    if groove in ('full+', 'peak'):
        for s in (0.25, 0.75):
            mix.add('tamb', tl.t(b + s), shaker(0.25 * lv, rng))


def b_perc(mix, tl, shot, lv):
    groove = B_GROOVE[shot]
    b0, length = tl.start[shot], tl.beats[shot]
    if groove == 'half':
        for bar in steps(b0, length, 4):
            mix.add('stomp', tl.t(bar), stomp(0.8 * lv, mix.rng))
            mix.add('clapC', tl.t(bar + 2), clap(0.55 * lv, mix.rng))
            mix.add('tamb', tl.t(bar + 2), tambourine(0.3 * lv, mix.rng))
        return
    if groove in ('none', 'quarters'):
        return
    for i, b in enumerate(steps(b0, length, 1)):
        b_beat(mix, tl, b, i % 4, lv, groove)
    if length % 4:  # dial pickup: double stomp into the drop
        for s in (0, 0.5):
            mix.add('stomp', tl.t(b0 + length - 1 + s), stomp(0.6 * lv, mix.rng))


def b_hits(mix, tl):
    rng = mix.rng
    mix.add('fx', tl.t(tl.start['needle']) - 1.0, 0.18 * swell(1.0, rng))
    mix.add('fx', tl.t(tl.start['multi']) - 1.0, 0.2 * swell(1.0, rng))
    end = tl.start['end']
    mix.add('stomp', tl.t(end), stomp(0.9, rng))
    mix.add('clapC', tl.t(end), clap(0.6, rng))
    mix.add('bass', tl.t(end), round_bass(B_BASS['G'], 2.2, 0.55, 900))


def compose_b():
    tl = Timeline(B_BEATS)
    mix = Mix(120)
    rng = mix.rng
    for shot in SHOTS:
        lv = B_LEVEL[shot]
        b_strums(mix, tl, shot, lv)
        b_bass(mix, tl, shot, lv)
        b_perc(mix, tl, shot, lv)
        play_melody(mix, tl, 'glock', B_GLOCK, shot, lambda m, d, v, p: glock(m, v), 0.32 * lv, OCTAVE)
        play_melody(mix, tl, 'whistle', B_WHISTLE, shot, lambda m, d, v, p: whistle(m, d, v, rng), 0.3 * lv)
    b_hits(mix, tl)
    taps(mix)
    body = mix.buses['gtr']
    mix.buses['gtr'] = body + 0.5 * bp(body, 90, 220) + 0.25 * bp(body, 2500, 5000)
    buses = {'gtr': (.6, -.25, .15, .7), 'gtr2': (.45, .55, .15, 0), 'bass': (.55, 0, 0, 0),
             'stomp': (.75, 0, .15, 0), 'clapL': (.3, -.5, .2, 0), 'clapR': (.3, .5, .2, 0), 'clapC': (.3, 0, .2, 0),
             'tamb': (.35, .35, .1, 0), 'glock': (.45, .2, .3, 0), 'whistle': (.5, -.05, .3, 0),
             'fx': (.3, 0, .2, 0), 'tick': (.6, 0, .1, 0)}
    return finish(master(mixdown(mix, buses, (1.1, 4.5, 6500, 0.012)))), tl


# ======================================================================= CANDIDATE C — Cantopop-band soft-rock lift (E major)
C_BEATS = (3, 4, 5, 4, 4, 4, 4, 4, 6, 5, 4, 3)
C_CHORDS = {  # name: (bass MIDI, piano/guitar voicing)
    'E': (40, [52, 56, 59, 66]), 'B/D#': (39, [54, 59, 63, 66]), 'C#m7': (37, [56, 59, 61, 64]),
    'A': (33, [57, 59, 61, 64]), 'Bsus': (35, [54, 59, 64, 66]), 'B': (35, [54, 59, 63, 66]),
    'E/G#': (44, [52, 56, 59, 66]), 'F#m7': (42, [57, 61, 64, 66]),
}
C_PROG = {
    'logo': [('E', 3)], 'stack': [('E', 2), ('B/D#', 2)], 'dial': [('C#m7', 2), ('A', 2), ('Bsus', 1)],
    'needle': [('E', 2), ('B/D#', 2)], 'arc': [('C#m7', 2), ('A', 2)], 'booklet': [('E/G#', 2), ('A', 2)],
    'mv': [('F#m7', 2), ('B', 2)], 'fav': [('A', 2), ('B', 2)], 'duo': [('C#m7', 2), ('A', 2), ('B', 2)],
    'multi': [('E', 2), ('B/D#', 1), ('C#m7', 1), ('B', 1)], 'cta': [('A', 2), ('B', 2)], 'end': [('E', 3)],
}
C_MELODY = {
    'logo': [(1, .5, 71), (1.5, 1.5, 76)],
    'stack': [(0, 1, 68), (1, .5, 71), (1.5, 1.5, 76), (3, 1, 75)],
    'dial': [(0, 1, 73), (1, .5, 71), (1.5, .5, 68), (2, 2, 69), (4, 1, 71)],
    'needle': [(0, .5, 76), (.5, .5, 75), (1, 1, 71), (2, .5, 73), (2.5, .5, 75), (3, 1, 78)],
    'arc': [(0, 1, 76), (1, .5, 73), (1.5, .5, 71), (2, 1.5, 73), (3.5, .5, 71)],
    'booklet': [(0, .5, 68), (.5, .5, 71), (1, 1, 76), (2, .5, 78), (2.5, .5, 76), (3, 1, 73)],
    'mv': [(0, 1, 73), (1, 1, 76), (2, .5, 78), (2.5, .5, 80), (3, 1, 78)],
    'fav': [(0, .5, 76), (.5, .5, 78), (1, 1, 80), (2, 1, 81), (3, 1, 78)],
    'duo': [(0, 1.5, 80), (1.5, .5, 78), (2, 2, 76), (4, 1, 75), (5, 1, 78)],
    'multi': [(0, 1, 83), (1, .5, 80), (1.5, .5, 78), (2, 1, 80), (3, .5, 76), (3.5, .5, 78), (4, 1, 76)],
    'cta': [(0, 1, 73), (1, 1, 71), (2, 2, 75)],
    'end': [(0, 3, 76)],
}
C_LEVEL = {'logo': .5, 'stack': .6, 'dial': .6, 'needle': .78, 'arc': .8, 'booklet': .83, 'mv': .87, 'fav': .9,
           'duo': .76, 'multi': 1.0, 'cta': .56, 'end': .6}
C_DRUMS = {'logo': 'none', 'stack': 'none', 'dial': 'none', 'needle': 'soft', 'arc': 'soft', 'booklet': 'band',
           'mv': 'band', 'fav': 'drive', 'duo': 'half', 'multi': 'peak', 'cta': 'rim', 'end': 'none'}
C_GUITAR_FROM = 'arc'
C_ARP_ORDER = (0, 1, 2, 3, 2, 1, 3, 2)


def c_piano(mix, tl, shot, lv):
    """Left hand: root + fifth on chord change; right hand: 8th-note broken chord (block chords at the peak)."""
    rng = mix.rng
    for name, b0, length in chord_spans(tl, C_PROG, shot):
        root, voicing = C_CHORDS[name]
        mix.add('piano', tl.t(b0), piano(root + OCTAVE, tl.span(b0, length), 0.5 * lv, rng))
        if shot in ('multi', 'end', 'logo'):
            for m in voicing:
                mix.add('piano', tl.t(b0), piano(m, tl.span(b0, length), 0.4 * lv, rng))
            continue
        for k, b in enumerate(steps(b0, length, 0.5)):
            m = voicing[C_ARP_ORDER[k % len(C_ARP_ORDER)]]
            mix.add('piano', humanize(mix, tl.t(b), 0.003), piano(m, tl.span(b, 0.9), 0.28 * lv, rng))


def c_guitar(mix, tl, shot, lv):
    if SHOTS.index(shot) < SHOTS.index(C_GUITAR_FROM) or shot == 'end':
        return
    rng = mix.rng
    for name, b0, length in chord_spans(tl, C_PROG, shot):
        voicing = [m + OCTAVE for m in C_CHORDS[name][1]]
        if shot in ('duo', 'multi'):
            mix.add('egtr', tl.t(b0), strum(voicing, tl.span(b0, length), 0.22 * lv, True, rng, 3.0, 0.7))
        if shot == 'duo':
            continue
        for k, b in enumerate(steps(b0, length, 0.5)):
            m = voicing[(k * 2 + 1) % len(voicing)]
            mix.add('egtr', tl.t(b), ks_string(m, tl.span(b, 0.8), 0.2 * lv, rng, 2.5, 0.75))


def c_power(mix, tl, shot, lv):
    """Peak only: palm-open power chords (root, fifth, octave) under the anthem."""
    if shot != 'multi':
        return
    for name, b0, length in chord_spans(tl, C_PROG, shot):
        r = C_CHORDS[name][0] + OCTAVE
        sig = strum([r, r + 7, r + OCTAVE], tl.span(b0, length), 0.35 * lv, True, mix.rng, 3.0, 0.4)
        mix.add('drive', tl.t(b0), np.tanh(4 * sig) / 2)


def c_bass(mix, tl, shot, lv):
    if shot in ('logo', 'stack'):
        return
    eighths = C_DRUMS[shot] in ('band', 'drive', 'peak')
    for name, b0, length in chord_spans(tl, C_PROG, shot):
        root = C_CHORDS[name][0]
        step = 0.5 if eighths else length
        for b in steps(b0, length, step):
            mix.add('bass', tl.t(b), round_bass(root, tl.span(b, step) * 0.88, 0.62 * lv, 1100))


def c_drum_beat(mix, tl, b, pos, lv, style):
    rng = mix.rng
    if pos in (0, 2) or (pos == 2.5 and style in ('drive', 'peak')):
        mix.add('drums', tl.t(b), kick(0.85 * lv, rng, 120, 46, 9))
    if pos in (1, 3):
        mix.add('drums', tl.t(b), snare((0.45 if style == 'soft' else 0.7) * lv, rng, 190, 1.0, 13))
    sub = 0.25 if style in ('drive', 'peak') else 0.5
    for s in np.arange(0, 1, sub):
        mix.add('drums', humanize(mix, tl.t(b + s), 0.003), hat((0.22 if s == 0 else 0.13) * lv, rng))


def c_drums(mix, tl, shot, lv):
    style = C_DRUMS[shot]
    b0, length = tl.start[shot], tl.beats[shot]
    if style == 'none':
        return
    if style == 'rim':
        for b in steps(b0, length, 1):
            mix.add('drums', tl.t(b), rim((0.35 if b % 2 else 0.2) * lv, mix.rng))
        return
    if style == 'half':
        for bar in steps(b0, length, 4):
            mix.add('drums', tl.t(bar), kick(0.85 * lv, mix.rng, 120, 46, 9))
            if bar + 2 < b0 + length:
                mix.add('drums', tl.t(bar + 2), snare(0.7 * lv, mix.rng, 180, 1.0, 10))
            for s in steps(bar, min(4, b0 + length - bar), 0.5):
                mix.add('drums', tl.t(s), hat(0.14 * lv, mix.rng, open_=(s % 2 == 1.5)))
        return
    for b in steps(b0, min(length, 4), 1):
        c_drum_beat(mix, tl, b, (b - b0) % 4, lv, style)
    for k, s in enumerate(np.arange(4, length, 0.25)):  # odd 5th beat: tom fill pickup
        mix.add('drums', tl.t(b0 + s), tom(52 - 3 * k, 0.5 * lv))


def c_hits(mix, tl):
    rng = mix.rng
    dial_end = tl.start['needle']
    for k, s in enumerate(np.arange(-1, 0, 0.25)):
        mix.add('drums', tl.t(dial_end + s), tom(50 - 3 * k, 0.35))
    mix.add('fx', tl.t(dial_end) - 1.3, 0.25 * swell(1.3, rng))
    for shot, v in (('needle', .35), ('mv', .4), ('duo', .45), ('multi', .65)):
        mix.add('crash', tl.t(tl.start[shot]), crash(v, rng))
    mix.add('fx', tl.t(tl.start['multi']) - 1.6, 0.4 * swell(1.6, rng))
    for k, s in enumerate(np.arange(-2, 0, 0.25)):
        mix.add('drums', tl.t(tl.start['multi'] + s), snare(0.12 + 0.05 * k, rng, 190, 1.0, 14))
    end = tl.start['end']
    mix.add('crash', tl.t(end), crash(0.4, rng, 2.5))
    mix.add('drums', tl.t(end), kick(0.95, rng, 120, 46, 7))
    mix.add('bass', tl.t(end), round_bass(C_CHORDS['E'][0], 2.2, 0.65, 1100))
    mix.add('drive', tl.t(end), np.tanh(4 * strum([52, 59, 64], 2.2, 0.3, True, rng, 3.0, 0.4)) / 2)


def c_pads_and_leads(mix, tl, shot, lv):
    rng = mix.rng
    if shot in ('duo', 'multi', 'end', 'fav'):
        for name, b0, length in chord_spans(tl, C_PROG, shot):
            ms = [m + OCTAVE for m in C_CHORDS[name][1]]
            mix.add('pad', tl.t(b0), pad(ms, tl.span(b0, length), rng, 2400, 0.25) * (0.22 if shot != 'fav' else 0.1) * lv)
    piano_voice = lambda m, d, v, p: piano(m, d, v, rng)  # noqa: E731
    play_melody(mix, tl, 'melody', C_MELODY, shot, piano_voice, 0.55 * lv, OCTAVE if shot == 'multi' else 0)
    if shot in ('duo', 'multi'):
        play_melody(mix, tl, 'lead', C_MELODY, shot, lead_guitar, 0.45 * lv)


def compose_c():
    tl = Timeline(C_BEATS)
    mix = Mix(88)
    for shot in SHOTS:
        lv = C_LEVEL[shot]
        c_piano(mix, tl, shot, lv)
        c_guitar(mix, tl, shot, lv)
        c_power(mix, tl, shot, lv)
        c_bass(mix, tl, shot, lv)
        c_drums(mix, tl, shot, lv)
        c_pads_and_leads(mix, tl, shot, lv)
    c_hits(mix, tl)
    taps(mix)
    buses = {'piano': (1.3, .12, .3, 0), 'melody': (1.0, -.05, .35, 0), 'egtr': (.4, -.45, .35, .7),
             'drive': (.35, .4, .15, .8), 'bass': (.65, 0, 0, 0), 'drums': (.7, 0, .12, 0), 'crash': (.2, .25, .15, 0),
             'pad': (.45, 0, .45, .6), 'lead': (.42, 0, .35, 0), 'fx': (.35, 0, .25, 0), 'tick': (.6, 0, .1, 0)}
    return finish(master(mixdown(mix, buses, (2.2, 2.8, 6000, 0.025)))), tl


# ======================================================================= CANDIDATE A2 — A revised: one constant tempo, real band
# One tempo for the whole piece: the needle downbeat (9.356 s) to the end hit (37.5 s) is exactly A2_NEEDLE_TO_END
# beats; the intro is counted back from the needle on the same grid. Shot sections start on the beat nearest each cut.
A2_NEEDLE_S = 9.356
A2_END_HIT_S = 37.5
A2_NEEDLE_TO_END = 53
A2_BEAT_S = (A2_END_HIT_S - A2_NEEDLE_S) / A2_NEEDLE_TO_END
A2_NEEDLE_BEAT = int(np.floor(A2_NEEDLE_S / A2_BEAT_S))  # first beat of the grid sits a little after 0 s
A2_SWING = 0.12


class ConstantTimeline:
    """Same interface as Timeline, but a single tempo; sections start on the grid beat nearest each cut."""

    def __init__(self):
        self.start = {s: float(round(self.beat_of(t))) for s, t in zip(SHOTS, SHOT_START_S)}
        self.start['logo'] = 0.0
        ends = [self.start[s] for s in SHOTS[1:]] + [float(np.floor(self.beat_of(DURATION_S)))]
        self.beats = {s: e - self.start[s] for s, e in zip(SHOTS, ends)}
        self.shot_beat = np.array([self.start[s] for s in SHOTS] + [ends[-1]])

    @staticmethod
    def beat_of(t_s):
        return A2_NEEDLE_BEAT + (t_s - A2_NEEDLE_S) / A2_BEAT_S

    def t(self, beat):
        return A2_NEEDLE_S + (beat - A2_NEEDLE_BEAT) * A2_BEAT_S

    def span(self, beat, length):
        return length * A2_BEAT_S

    def bpm(self, shot):
        return 60 / A2_BEAT_S


A2_PROG = dict(A_PROG, logo=[('Bbmaj9', 4)], end=[('Fmaj9', 4)],
               multi=[('Fmaj9', 2), ('Am7', 2), ('Bbmaj9', 2), ('C13sus', 1)])
A2_SYNTH_LEAD = {k: A_LEAD[k] for k in ('arc', 'mv', 'fav', 'duo', 'cta')}
A2_SYNTH_LEAD['multi'] = A_LEAD['multi'][:-2]
A2_PIANO_HOOK = {'needle': A_LEAD['needle'], 'booklet': A_LEAD['booklet'], 'fav': A_LEAD['fav'],
                 'multi': A2_SYNTH_LEAD['multi'], 'stack': [(1.5, .5, 72), (2, .5, 74), (2.5, 1.5, 77), (4.5, 1.5, 76)]}
A2_GUITAR_FILLS = {  # (beat in shot, 16th notes) — short clean-guitar licks
    'booklet': (5.5, [69, 72, 74]), 'fav': (5.25, [81, 79, 77, 74]), 'duo': (9.0, [72, 70, 67, 65]),
    'arc': (5.5, [74, 72])}
A2_LEVEL = {'logo': .5, 'stack': .55, 'dial': .62, 'needle': .8, 'arc': .8, 'booklet': .8, 'mv': .8, 'fav': .8,
            'duo': .7, 'multi': 1.0, 'cta': .55, 'end': .6}
A2_BAND_FROM = 'needle'
A2_HALF = 'duo'
A2_PEAK = 'multi'
A2_LIGHT = 'cta'
HAT_SQUARE_HZ = (205.3, 304.4, 369.6, 522.7, 540.0, 800.0)
HAT_FREQ_SCALE = 1.9


def band_on(shot):
    return SHOTS.index(A2_BAND_FROM) <= SHOTS.index(shot) <= SHOTS.index(A2_PEAK)


# ---------------- A2 instruments
def kit_kick(vel, rng):
    n = int(0.4 * SR)
    t = times(n)
    f = 52 + 100 * np.exp(-t * 35)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)
    beater = 0.3 * hp(noise(rng, n), 2500) * np.exp(-t * 350) + 0.2 * np.sin(2 * np.pi * 1400 * t) * np.exp(-t * 200)
    return vel * (body + beater)


def kit_snare(vel, rng):
    n = int(0.35 * SR)
    t = times(n)
    body = 0.55 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 22) + 0.3 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 30)
    wires = bp(noise(rng, n), 1800, 10000) * np.exp(-t * 16)
    crack = 0.5 * hp(noise(rng, n), 4000) * np.exp(-t * 110)
    return vel * (body + wires + crack)


def metal(rng, n, hp_hz):
    t = times(n)
    sig = sum(np.sign(np.sin(2 * np.pi * f * HAT_FREQ_SCALE * t + rng.uniform(0, 6.28))) for f in HAT_SQUARE_HZ)
    return hp(bp(sig / len(HAT_SQUARE_HZ), hp_hz, 16000, 2) + 0.3 * hp(noise(rng, n), hp_hz), hp_hz, 2)


def kit_hat(vel, rng, open_=False):
    n = int((0.35 if open_ else 0.07) * SR)
    return vel * metal(rng, n, 6500) * np.exp(-times(n) * (8 if open_ else 55))


def kit_crash(vel, rng, seconds=2.6):
    n = int(seconds * SR)
    return vel * metal(rng, n, 3500) * np.exp(-times(n) * 1.5) * np.minimum(times(n) / 0.002, 1)


def e_bass(m, dur, vel, rng, pop=False):
    """Fingered electric bass: Karplus–Strong string for the pluck and note definition, sine for weight."""
    ks = ks_string(m, dur, 1.0, rng, t60_s=1.6, bright=0.6 if pop else 0.32, pick_pos=0.12)
    ks /= np.abs(ks).max() + 1e-9
    n = len(ks)
    t = times(n)
    sub = np.sin(2 * np.pi * midi_hz(m) * t) * (0.6 + 0.4 * np.exp(-t * 4)) * attack_release(n, int(dur * SR), 0.003)
    return lp(np.tanh(1.4 * (0.8 * ks + 0.55 * sub)), 3800 if pop else 2400, 2) * vel


def gtr_voicing(chord):
    return [m + OCTAVE for m in A_CHORDS[chord][1][1:]]


def gtr_stab(voicing, dur, vel, rng):
    """Clean electric chord stab: fast down-stroke, bright, short ring."""
    n = int((dur + 0.05) * SR)
    out = np.zeros(n)
    for i, m in enumerate(voicing):
        s = ks_string(m, dur, vel * rng.uniform(0.85, 1), rng, 0.9, 0.85, 0.15)
        a = int(i * 0.004 * SR)
        out[a:] += s[:n - a]
    return out


def gtr_chk(voicing, vel, rng):
    """Fret-hand-muted 'chk': dead strings, mostly pick noise."""
    n = int(0.06 * SR)
    t = times(n)
    dead = sum(ks_string(m, 0.04, 1.0, rng, 0.05, 0.9) [:n] for m in voicing) / len(voicing)
    return vel * (dead + 0.5 * bp(noise(rng, n), 1500, 5000) * np.exp(-t * 90))


# ---------------- A2 parts
def a2_keys(mix, tl, shot, lv, prog=A2_PROG):
    """Rhodes comping (from A) everywhere; acoustic piano voicings in the intro, the peak and the end."""
    a_ep_comp_prog(mix, tl, shot, lv, prog)
    if shot in ('logo', 'stack', 'dial', 'multi', 'end'):
        for name, b0, length in chord_spans(tl, prog, shot):
            root, voicing = A_CHORDS[name]
            hits = [(0, length)] if shot != 'multi' else [(x, 1.5) for x in np.arange(0, length, 2)]
            for off, ln in hits:
                for i, m in enumerate([root + OCTAVE] + voicing):
                    mix.add('piano', tl.t(b0 + off) + i * 0.008, piano(m, tl.span(b0, min(ln, length - off)), 0.4 * lv, mix.rng))


def a_ep_comp_prog(mix, tl, shot, lv, prog=A2_PROG):
    sparse = shot in ('logo', 'stack', 'end')
    for name, b0, length in chord_spans(tl, prog, shot):
        voicing = A_CHORDS[name][1]
        hits = [(0, length, 1.0)] if sparse else [
            (c * 2 + off, ln, v) for c in range(int(np.ceil(length / 2)))
            for off, ln, v in A_COMP_CELLS[c % 2] if c * 2 + off < length]
        for off, ln, v in hits:
            t0 = tl.t(swing(b0 + off, A2_SWING))
            for i, m in enumerate(voicing):
                mix.add('ep', t0 + i * (0.012 if sparse else 0.003), rhodes(m, tl.span(b0 + off, ln), 0.3 * v * lv))
        if shot in ('multi', 'duo'):
            mix.add('pad', tl.t(b0), pad([m + OCTAVE for m in voicing[1:]], tl.span(b0, length), mix.rng, 2200) * 0.12 * lv)


def a2_guitar(mix, tl, shot, lv, prog=A2_PROG, grid_pos=False):
    """From the needle on: muted 16th 'cutting' with off-beat chord stabs; sustained chords in the half-time duo."""
    if not band_on(shot):
        return
    rng = mix.rng
    for name, b0, length in chord_spans(tl, prog, shot):
        v = gtr_voicing(name)
        if shot == A2_HALF:
            mix.add('gtr', tl.t(b0), gtr_stab(v, tl.span(b0, length) * 0.9, 0.35 * lv, rng))
            continue
        for s in np.arange(0, length, 0.25):
            b = b0 + s
            pos = (b - A2_NEEDLE_BEAT) % 2 if grid_pos else s % 2  # grid_pos: stabs stay off-beat across 1.5-beat chords
            if pos in (0.5, 1.5):
                mix.add('gtr', tl.t(swing(b, A2_SWING)), gtr_stab(v, tl.span(b, 0.2), 0.42 * lv, rng))
            elif pos == 1.75:
                mix.add('gtr', tl.t(swing(b, A2_SWING)), gtr_stab(v, tl.span(b, 0.12), 0.22 * lv, rng))
            else:
                mix.add('gtr', tl.t(swing(b, A2_SWING)), gtr_chk(v, 0.2 * lv, rng))
    if shot in A2_GUITAR_FILLS:
        off, notes = A2_GUITAR_FILLS[shot]
        for k, m in enumerate(notes):
            b = tl.start[shot] + off + 0.25 * k
            mix.add('gtr', tl.t(swing(b, A2_SWING)), ks_string(m, tl.span(b, 0.3), 0.4 * lv, rng, 1.2, 0.8, 0.15))


def a2_bass(mix, tl, shot, lv, prog=A2_PROG):
    rng = mix.rng
    if shot == 'logo':
        return
    for name, b0, length in chord_spans(tl, prog, shot):
        root = A_CHORDS[name][0]
        if not band_on(shot) or shot == A2_HALF:
            for b in steps(b0, length, 2):
                mix.add('bass', tl.t(b), e_bass(root, tl.span(b, min(2, b0 + length - b)) * 0.9, 0.6 * lv, rng))
            continue
        for b in steps(b0, length, 2):
            octave_pop = (b - b0) % 4 == 0
            line = [(0, .75, root, False), (.75, .25, root, False), (1.5, .5, root + (OCTAVE if octave_pop else 7), octave_pop)]
            for off, ln, m, pop in line:
                if b + off < b0 + length:
                    mix.add('bass', tl.t(swing(b + off, A2_SWING)), e_bass(m, tl.span(b, ln) * 0.9, 0.62 * lv, rng, pop))


def a2_cell(mix, tl, b, cell, lv, peak):
    """One 2-beat cell of the kit: same subdivisions everywhere (16th hats); the peak only adds layers."""
    rng = mix.rng
    for k in ((0, 0.75) if cell % 2 == 0 else (0.5,)):
        mix.add('drums', tl.t(swing(b + k, A2_SWING)), kit_kick(0.8 * lv, rng))
    mix.add('drums', tl.t(b + 1), kit_snare(0.6 * lv, rng))
    mix.add('drums', tl.t(swing(b + 1.75, A2_SWING)), kit_snare(0.1 * lv, rng))
    for s in np.arange(0, 2, 0.25):
        accent = 1.0 if s % 0.5 == 0 else 0.5
        mix.add('drums', humanize(mix, tl.t(swing(b + s, A2_SWING)), 0.003), kit_hat(0.28 * accent * lv, rng))
    if peak:
        mix.add('perc', tl.t(b + 1), clap(0.3 * lv, rng))
        mix.add('perc', tl.t(b), tambourine(0.25 * lv, rng))


def a2_drums(mix, tl, shot, lv):
    b0, length = tl.start[shot], tl.beats[shot]
    rng = mix.rng
    if shot == 'dial':
        for s in steps(b0, length - 1, 0.5):
            mix.add('drums', tl.t(swing(s, A2_SWING)), kit_hat(0.2 * lv, rng))
    elif shot == A2_HALF:
        for bar in steps(b0, length, 4):
            mix.add('drums', tl.t(bar), kit_kick(0.8 * lv, rng))
            for off, fn in ((2.5, 'k'), (2, 's')):
                if bar + off < b0 + length:
                    mix.add('drums', tl.t(swing(bar + off, A2_SWING)), kit_kick(0.5 * lv, rng) if fn == 'k' else kit_snare(0.6 * lv, rng))
            for s in steps(bar, min(4, b0 + length - bar), 0.5):
                mix.add('drums', tl.t(swing(s, A2_SWING)), kit_hat(0.22 * lv, rng))
    elif band_on(shot):
        for i, b in enumerate(steps(b0, length - (length % 2), 2)):
            a2_cell(mix, tl, b, i, lv, shot == A2_PEAK)
    elif shot == A2_LIGHT:
        for b in steps(b0, length, 1):
            mix.add('drums', tl.t(b), rim(0.3 * lv, rng) if (b - b0) % 2 else kit_kick(0.4 * lv, rng))
            for s in (0, 0.5):
                mix.add('drums', tl.t(swing(b + s, A2_SWING)), kit_hat(0.14 * lv, rng))
    if length % 2:  # odd last beat (dial, multi): snare pickup into the next shot
        for k, s in enumerate(np.arange(0, 1, 0.25)):
            mix.add('drums', tl.t(b0 + length - 1 + s), kit_snare((0.18 + 0.08 * k) * lv, rng))


def a2_hits(mix, tl):
    rng = mix.rng
    for shot, v, sw in (('needle', .3, 1.2), ('multi', .38, 1.2)):
        b = tl.start[shot]
        mix.add('fx', tl.t(b) - sw, 0.22 * swell(sw, rng))
        mix.add('crash', tl.t(b), kit_crash(v, rng))
    mix.add('crash', tl.t(tl.start['duo']), kit_crash(0.2, rng))
    end = tl.start['end']
    mix.add('drums', tl.t(end), kit_kick(0.85, rng))
    mix.add('crash', tl.t(end), kit_crash(0.3, rng, 2.6))
    mix.add('bass', tl.t(end), e_bass(A_CHORDS['Fmaj9'][0], 2.2, 0.6, rng))
    mix.add('gtr', tl.t(end), gtr_stab(gtr_voicing('Fmaj9'), 2.0, 0.35, rng))
    mix.add('ep', tl.t(end) + 0.25, rhodes(81, 1.6, 0.18))


def a2_melodies(mix, tl, shot, lv):
    rng = mix.rng
    play_melody(mix, tl, 'lead', A2_SYNTH_LEAD, shot, lambda m, d, v, p: synth_lead(m, d, v, p, 2200), 0.3 * lv)
    piano_voice = lambda m, d, v, p: piano(m, d, v, rng)  # noqa: E731
    play_melody(mix, tl, 'piano', A2_PIANO_HOOK, shot, piano_voice, 0.75 * lv, OCTAVE if shot == A2_PEAK else 0)
    if shot == A2_PEAK:
        play_melody(mix, tl, 'lead2', A2_SYNTH_LEAD, shot, lambda m, d, v, p: rhodes(m, d, v), 0.22 * lv, OCTAVE)


def compose_a2():
    tl = ConstantTimeline()
    mix = Mix(95)
    for shot in SHOTS:
        lv = A2_LEVEL[shot]
        a2_keys(mix, tl, shot, lv)
        a2_guitar(mix, tl, shot, lv)
        a2_bass(mix, tl, shot, lv)
        a2_drums(mix, tl, shot, lv)
        a2_melodies(mix, tl, shot, lv)
    a2_hits(mix, tl)
    mix.buses['vinyl'] = vinyl_noise(mix.rng)
    taps(mix)
    mix.buses['drums'] = np.tanh(1.3 * lp(mix.buses['drums'], 14000, 2)) / 1.3
    mix.buses['gtr'] = hp(mix.buses['gtr'], 180, 2)
    buses = {'ep': (.38, tremolo_pan(3.2, .35), .25, 0), 'piano': (1.5, .15, .3, 0), 'pad': (1.0, 0, .4, .5),
             'gtr': (1.5, -.4, .18, .6), 'bass': (.5, 0, 0, 0), 'drums': (.62, 0, .1, 0), 'perc': (.8, .2, .1, 0),
             'crash': (.2, .25, .1, 0), 'lead': (.36, -.1, .3, 0), 'lead2': (.3, .25, .3, 0),
             'fx': (.35, 0, .2, 0), 'vinyl': (.2, 0, 0, .8), 'tick': (.6, 0, .1, 0)}
    st = master(lp(mixdown(mix, buses, (1.4, 3.8, 6500, 0.02)), 15000, 2), A2_MASTER_DRIVE)
    return finish(peak_limit(spin_down(st), A2_LIMIT_DB)), tl


# ======================================================================= CANDIDATE A3 — A2 + re-cut multi, smooth multi→CTA
# Same constant 113 BPM grid as A2. Multi follows the new picture: three device landings on the grid, one layer
# added per landing (peak at the third, held through the line-up), then a decrescendo that rings across the CTA cut.
A3_LANDINGS = tuple(A2_NEEDLE_BEAT + b for b in (42, 43.5, 45))  # computer/tablet, phone, HomeView
A3_DECRESCENDO_BEATS = 1.0
A3_PROG = dict(A2_PROG, multi=[('Gm9', 2), ('Am7', 1.5), ('Bbmaj9', 1.5), ('Fmaj9', 2)])
A3_MELODY = {'multi': [(0, .5, 74), (.5, .5, 77), (1, 1, 79), (2, 1, 81), (3, .5, 79), (3.5, 1, 82), (4.5, .5, 81),
                       (5, 1, 84)]}
A3_FILL = (6.0, [81, 79, 77, 74])  # descending piano 8ths over the last beat of multi
A3_MULTI_LEVEL = ((0, .82), (2, .9), (3.5, .95), (5, 1.0))  # (beat in multi, level) — one step per landing
A3_CTA_LEVEL = 1.05
A3_LEVEL = dict(A2_LEVEL, booklet=.74, mv=.74, fav=.7)  # leave headroom so multi is the clear peak
A3_LANDING_PIANO = 0.32
A3_LANDING_PIANO_STEP = 0.05
A3_BUILD_GAINS = (.78, .88, .96, 1.12)  # band-bus gain before the first landing, then after each landing
A3_SETTLE_GAIN = 0.72
A3_DIP_GAIN = 0.6
A3_SWEEP_HZ = 900
A3_SWEEP_MIX = 0.5
A3_VINYL_GAIN = 0.1  # −6 dB vs A2
A3_CRACKLE_MAX_CLICK = 2.0  # isolated loud clicks made AAC overshoot by ~3 dB
A3_LIMIT_DB = 3.0
A3_GTR_CREST = 4.0  # soft-clip guitar spikes above this many × the bus RMS (random-excitation stabs hit AAC hard)  # more peak reduction than A2: the quieter CTA lowers loudness, AAC overshoot needs the headroom
A3_BAND_BUSES = ('gtr', 'ep', 'bass', 'lead', 'lead2', 'drums', 'perc')


def a3_level(off):
    return [lv for o, lv in A3_MULTI_LEVEL if off >= o][-1]


def a3_landing_accent(mix, tl, b, k, chord):
    """Kick + piano chord + guitar stab on a device landing; crash on the first and the last."""
    rng = mix.rng
    root, voicing = A_CHORDS[chord]
    last = k == len(A3_LANDINGS) - 1
    ring = 3.5 if last else 1.2
    mix.add('drums', tl.t(b), kit_kick(0.9, rng))
    mix.add('gtr', tl.t(b), gtr_stab(gtr_voicing(chord), tl.span(b, 1.0), 0.5, rng))
    for i, m in enumerate([root + OCTAVE] + voicing + ([voicing[-1] + OCTAVE] if last else [])):
        mix.add('piano', tl.t(b) + i * 0.006, piano(m, tl.span(b, ring), A3_LANDING_PIANO + A3_LANDING_PIANO_STEP * k, rng))
    if k in (0, len(A3_LANDINGS) - 1):
        mix.add('crash', tl.t(b), kit_crash(0.3 if k == 0 else 0.42, rng, 3.0))


def a3_multi_drums(mix, tl, b0, decresc):
    rng = mix.rng
    for i, b in enumerate(steps(b0, decresc - b0, 2)):
        lv = a3_level(b - b0)
        a2_cell(mix, tl, b, i, lv, False)
        if b + 1 >= A3_LANDINGS[0]:
            mix.add('perc', tl.t(b + 1), clap(0.3 * lv, rng))
    for b in steps(A3_LANDINGS[1] + 0.5, decresc - A3_LANDINGS[1] - 0.5, 1):
        mix.add('perc', tl.t(b), tambourine(0.25, rng))
    for b in steps(A3_LANDINGS[2] + 0.5, decresc - A3_LANDINGS[2], 1):
        mix.add('drums', tl.t(b), kit_hat(0.18, rng, open_=True))
    for k, s in enumerate(np.arange(0, A3_DECRESCENDO_BEATS, 0.5)):  # decrescendo: hats + rim only
        mix.add('drums', tl.t(decresc + s), kit_hat(0.2 - 0.06 * k, rng))
        mix.add('drums', tl.t(decresc + s), rim(0.25 - 0.08 * k, rng))


def a3_multi(mix, tl):
    rng = mix.rng
    b0 = tl.start['multi']
    decresc = b0 + tl.beats['multi'] - A3_DECRESCENDO_BEATS
    lv = a3_level(0)
    a_ep_comp_prog(mix, tl, 'multi', lv, A3_PROG)
    a2_guitar(mix, tl, 'multi', lv, A3_PROG, grid_pos=True)
    a2_bass(mix, tl, 'multi', lv, A3_PROG)
    a3_multi_drums(mix, tl, b0, decresc)
    for k, (b, chord) in enumerate(zip(A3_LANDINGS, ('Am7', 'Bbmaj9', 'Fmaj9'))):
        a3_landing_accent(mix, tl, b, k, chord)
    peak_voicing = [m + OCTAVE for m in A_CHORDS['Fmaj9'][1][1:]]
    mix.add('pad', tl.t(A3_LANDINGS[0]), pad(peak_voicing, tl.span(0, 3.0), rng, 2200) * 0.1)
    mix.add('pad', tl.t(A3_LANDINGS[2]), pad(peak_voicing, tl.span(0, 3.0), rng, 2600, 0.2) * 0.16)
    piano_voice = lambda m, d, v, p: piano(m, d, v, rng)  # noqa: E731
    play_melody(mix, tl, 'piano', A3_MELODY, 'multi', piano_voice, 0.7)
    play_melody(mix, tl, 'lead', A3_MELODY, 'multi', lambda m, d, v, p: synth_lead(m, d, v, p, 2200), 0.3)
    octave = {'multi': [n for n in A3_MELODY['multi'] if b0 + n[0] >= A3_LANDINGS[1]]}
    play_melody(mix, tl, 'lead2', octave, 'multi', lambda m, d, v, p: rhodes(m, d, v), 0.24, OCTAVE)
    off, notes = A3_FILL
    for k, m in enumerate(notes):
        b = b0 + off + 0.5 * k
        mix.add('piano', tl.t(b), piano(m, tl.span(b, 0.6), 0.4 - 0.05 * k, rng))


def a3_cta(mix, tl):
    lv = A3_CTA_LEVEL
    a2_keys(mix, tl, 'cta', lv, A3_PROG)
    a2_bass(mix, tl, 'cta', lv, A3_PROG)
    a2_drums(mix, tl, 'cta', lv)
    play_melody(mix, tl, 'lead', A2_SYNTH_LEAD, 'cta', lambda m, d, v, p: synth_lead(m, d, v, p, 2200), 0.3 * lv)


def automate(x, tl, points):
    """Piecewise-linear gain over beats: points = ((beat, gain), ...); 1 outside."""
    t = times(N_SAMPLES)
    bt = [tl.t(b) for b, _ in points]
    return x * np.interp(t, bt, [g for _, g in points], left=1.0, right=1.0)


def a3_transition(mix, tl):
    """Dip + gentle low-pass sweep on the band over the last beat of multi; recover into the CTA; CTA settles."""
    cut = tl.start['cta']
    a = cut - A3_DECRESCENDO_BEATS
    dip = ((a, 1.0), (cut, A3_DIP_GAIN), (cut + 0.5, 1.0))
    sweep = ((a - 0.01, 0.0), (cut, A3_SWEEP_MIX), (cut + 1.0, 0.0))
    settle = ((cut + 1, 1.0), (tl.start['end'] - 0.01, A3_SETTLE_GAIN), (tl.start['end'], 1.0))
    marks = (tl.start['multi'],) + A3_LANDINGS
    build = [p for b, g, nxt in zip(marks, A3_BUILD_GAINS, marks[1:] + (a,)) for p in ((b, g), (nxt - 0.01, g))]
    build += [(a, A3_BUILD_GAINS[-1]), (cut, 1.0)]
    for name in A3_BAND_BUSES + ('piano',):
        if name not in mix.buses:
            continue
        x = automate(automate(mix.buses[name], tl, build), tl, dip)
        w = np.interp(times(N_SAMPLES), [tl.t(b) for b, _ in sweep], [g for _, g in sweep], left=0, right=0)
        x = x * (1 - w) + lp(x, A3_SWEEP_HZ, 2) * w
        mix.buses[name] = automate(x, tl, settle)


def a3_hits(mix, tl):
    rng = mix.rng
    b = tl.start['needle']
    mix.add('fx', tl.t(b) - 1.2, 0.22 * swell(1.2, rng))
    mix.add('crash', tl.t(b), kit_crash(0.3, rng))
    mix.add('fx', tl.t(A3_LANDINGS[0]) - 1.0, 0.2 * swell(1.0, rng))
    mix.add('crash', tl.t(tl.start['duo']), kit_crash(0.2, rng))
    end = tl.start['end']
    mix.add('drums', tl.t(end), kit_kick(0.85, rng))
    mix.add('crash', tl.t(end), kit_crash(0.3, rng, 2.6))
    mix.add('bass', tl.t(end), e_bass(A_CHORDS['Fmaj9'][0], 2.2, 0.6, rng))
    mix.add('gtr', tl.t(end), gtr_stab(gtr_voicing('Fmaj9'), 2.0, 0.35, rng))
    mix.add('ep', tl.t(end) + 0.25, rhodes(81, 1.6, 0.18))


def compose_a3(spin=True):
    tl = ConstantTimeline()
    mix = Mix(95)
    for shot in SHOTS:
        if shot == 'multi':
            a3_multi(mix, tl)
            continue
        if shot == 'cta':
            a3_cta(mix, tl)
            continue
        lv = A3_LEVEL[shot]
        a2_keys(mix, tl, shot, lv)
        a2_guitar(mix, tl, shot, lv)
        a2_bass(mix, tl, shot, lv)
        a2_drums(mix, tl, shot, lv)
        a2_melodies(mix, tl, shot, lv)
    a3_hits(mix, tl)
    a3_transition(mix, tl)
    mix.buses['vinyl'] = vinyl_noise(mix.rng, A3_CRACKLE_MAX_CLICK)
    taps(mix)
    mix.buses['drums'] = np.tanh(1.3 * lp(mix.buses['drums'], 14000, 2)) / 1.3
    mix.buses['gtr'] = hp(mix.buses['gtr'], 180, 2)
    g = mix.buses['gtr']
    thr = A3_GTR_CREST * np.sqrt(np.mean(g[g != 0] ** 2))
    mix.buses['gtr'] = thr * np.tanh(g / thr)
    buses = {'ep': (.38, tremolo_pan(3.2, .35), .25, 0), 'piano': (1.5, .15, .3, 0), 'pad': (1.0, 0, .4, .5),
             'gtr': (1.5, -.4, .18, .6), 'bass': (.5, 0, 0, 0), 'drums': (.62, 0, .1, 0), 'perc': (.8, .2, .1, 0),
             'crash': (.2, .25, .1, 0), 'lead': (.36, -.1, .3, 0), 'lead2': (.3, .25, .3, 0),
             'fx': (.35, 0, .2, 0), 'vinyl': (A3_VINYL_GAIN, 0, 0, .8), 'tick': (.6, 0, .1, 0)}
    st = master(lp(mixdown(mix, buses, (1.4, 3.8, 6500, 0.02)), 15000, 2), A2_MASTER_DRIVE)
    if spin:
        st = spin_down(st)
    return finish(peak_limit(st, A3_LIMIT_DB)), tl


# ======================================================================= main
COMPOSERS = {'A': compose_a, 'B': compose_b, 'C': compose_c, 'A2': compose_a2, 'A3': compose_a3, 'A3-NOSPIN': lambda: compose_a3(spin=False)}


def main():
    which, out = sys.argv[1].upper(), sys.argv[2]
    st, tl = COMPOSERS[which]()
    sf.write(out, st.T.astype(np.float32), SR, subtype='PCM_24')
    tempi = ', '.join(f'{s} {tl.bpm(s):.1f}' for s in SHOTS)
    print(f'wrote {out} ({which}); beats {int(tl.shot_beat[-1])}; BPM per shot: {tempi}')


if __name__ == '__main__':
    main()
