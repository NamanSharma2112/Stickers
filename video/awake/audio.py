"""Soundtrack for the film: original, synthesised, 96 bpm. Needs numpy.
Times come from timeline.json; WAKE is when the engine really wakes Pop (the hand gets too close)."""
import json, sys, wave
from pathlib import Path
import numpy as np

T = json.loads((Path(__file__).parent / 'timeline.json').read_text())
SR, DUR, B = 48000, T['seconds'], T['beat']
N = int(SR * DUR)
rng = np.random.default_rng(5)
WAKE, LAST = 1.117, T['pokes'][5] + 0.08
bed, fx = np.zeros((N, 2)), np.zeros((N, 2))

def put(bus, t, s, vol=1.0, pan=0.0):
    i = round(t * SR)
    s = s[: max(0, N - i)]
    a = (pan + 1) * np.pi / 4
    bus[i:i + len(s), 0] += s * vol * np.cos(a)
    bus[i:i + len(s), 1] += s * vol * np.sin(a)

def ax(d): return np.arange(int(d * SR)) / SR
def env(t, d, a=0.004, k=5.0): return np.minimum(1, t / a) * np.exp(-k * t / d) * np.minimum(1, (d - t) / 0.01)
def glide(f0, f1, d, k=5.0, shape=1.0):
    t = ax(d); f = f0 * (f1 / f0) ** ((t / d) ** shape)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, d, k=k)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def marimba(m, d=0.7):
    t = ax(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.28 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 26) + 0.08 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 60)) * env(t, d, 0.002, 6)
def bass(m, d=0.5):
    t = ax(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(t, d, 0.005, 4)
def bell(m, d=1.6):
    t = ax(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 7)) * env(t, d, 0.003, 5)
def noise(d, lo, hi):
    n = int(d * SR); F = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    F *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    s = np.fft.irfft(F, n); return s / np.max(np.abs(s))
def swell(d, lo, hi): return noise(d, lo, hi) * np.sin(np.pi * ax(d) / d) ** 2
def shaker(): t = ax(0.06); return noise(0.06, 5000, 11000) * env(t, 0.06, 0.004, 5)
def boing(f, d=0.5, depth=0.35, rate=13):
    t = ax(d); fr = f * (1 + depth * np.sin(2 * np.pi * rate * t) * np.exp(-t * 7))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(t, d, 0.003, 5)

# ---- bed: one chord a bar; it stops dead when Fern has had enough, and thins while Inky is stretched
chords = [(48, [64, 67, 72, 76]), (45, [64, 69, 72, 76]), (41, [65, 69, 72, 77]), (43, [62, 67, 71, 74]), (48, [67, 72, 76, 79]), (41, [65, 69, 72, 77])]
riff = [0, 2, 1, 3, 2, 1, 3, 2]
for e in range(int(13.125 / (B / 2)) + 1):
    t = e * B / 2
    bar, step = int(t / (4 * B) + 1e-6), e % 8
    if t < 1.86 or LAST - 0.03 < t < T['pan3'] - 0.01 or T['grab'] + 0.2 < t < T['release'] + 0.2 or t > 13.1: continue
    root, notes = chords[min(bar, 5)]
    big = T['pull'] < t < T['home']
    put(bed, t, marimba(notes[riff[step]] + (12 if big and step % 2 else 0)), 0.20 if step % 2 else 0.26, -0.25 + 0.17 * riff[step])
    if step % 4 == 0 or (step == 3 and bar % 2) or (big and step % 2 == 0): put(bed, t, bass(root), 0.34)
    if step % 2: put(bed, t, shaker(), 0.07 if big else 0.045, 0.3)
# lullaby either side of the film
for t, m in [(0.0, 79), (B, 76)]: put(bed, t, bell(m), 0.11, 0.1)
for t, m in [(14.375, 79), (15.0, 76), (15.625, 72)]: put(bed, t, bell(m, 1.8), 0.12, 0.1)
for m, p in [(48, 0), (60, -0.3), (64, 0.3), (67, -0.1), (72, 0.15)]: put(bed, 13.125, marimba(m, 1.6) if m > 50 else bass(m, 1.4), 0.2, p)

# ---- contacts
for t in (0.12, 15.35): put(fx, t, swell(0.8, 250, 900), 0.07, 0.25)               # sleeping breath
put(fx, WAKE, glide(330, 1250, 0.16, 3), 0.34, 0.2); put(fx, WAKE + 0.02, boing(520, 0.45), 0.22, 0.2)
put(fx, WAKE + 0.56, glide(190, 85, 0.16), 0.4, 0.2)                                 # lands
for t, p in [(T['pan1'], 0.3), (T['pan2'], 0), (T['pan3'], -0.3)]: put(fx, t - 0.2, swell(0.5, 500, 3200), 0.08, p)
d = T['stroke'][1] - 3.07 + 0.15; t = ax(d)                                         # purr
purr = (noise(d, 60, 420) * 0.7 + np.sin(2 * np.pi * 58 * t) * 0.5) * (0.35 + 0.65 * np.maximum(0, np.sin(2 * np.pi * 23 * t)) ** 1.5)
put(fx, 3.07, purr * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.9 * t)), 0.42, 0.15)
for i, q in enumerate(T['pokes'][:5]):                                              # five friendly pokes, climbing
    r = 2 ** ([0, 2, 4, 7, 9][i] / 12)
    put(fx, q, noise(0.012, 1500, 7000) * env(ax(0.012), 0.012, 0.001, 4), 0.16, 0.15); put(fx, q + 0.075, glide(430 * r, 900 * r, 0.13, 4), 0.3, 0.15)
put(fx, LAST, glide(260, 95, 0.32, 3), 0.55, 0.15); put(fx, LAST, noise(0.05, 200, 1400) * env(ax(0.05), 0.05, 0.001, 4), 0.25, 0.15)
for i in range(3): put(fx, LAST + 0.27 + i * 0.29, glide(120, 60, 0.13), 0.38 - i * 0.07, 0.15)  # stomps
g0, g1 = T['grab'], T['release']; d = g1 - g0 - 0.06; t = ax(d)                      # rubber: rises with the hand, creaks while held
u = np.clip(t / 0.62, 0, 1); u = u * u * (3 - 2 * u)
f = 150 * 2 ** (1.25 * u + 0.05 * np.sin(2 * np.pi * 7 * t) * u + 0.12 * np.clip((t - 0.95) / 0.35, 0, 1))
ph = 2 * np.pi * np.cumsum(f) / SR
put(fx, g0 + 0.05, (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(5 * ph)) * (0.35 + 0.65 * u) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.02), 0.17, 0.25)
put(fx, g1, noise(0.03, 900, 6000) * env(ax(0.03), 0.03, 0.001, 4), 0.4, 0.2); put(fx, g1 + 0.01, boing(210, 0.8, 0.5, 10), 0.5, 0.1)
put(fx, T['pull'], swell(0.95, 300, 2600), 0.13)                                    # pull back
put(fx, T['wave'], noise(0.012, 1500, 7000) * env(ax(0.012), 0.012, 0.001, 4), 0.3, -0.5)
scale = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93]                                    # forty small hellos
for i in range(30):
    x = i / 29; put(fx, T['wave'] + 0.05 + x * 0.8, marimba(scale[(i * 3) % 10] + (12 if i % 7 == 0 else 0), 0.35), 0.10 * (1 - 0.45 * x), -0.7 + 1.4 * x)
put(fx, T['home'] - 0.25, swell(0.8, 300, 2600), 0.10)
put(fx, T['home'] + 0.36, glide(330, 880, 0.15, 3), 0.26, 0.2); put(fx, T['home'] + 0.9, glide(180, 80, 0.16), 0.34, 0.2)
t = ax(0.8); f = np.interp(t, [0, 0.3, 0.8], [330, 520, 230])                       # a small yawn
put(fx, T['yawn'] + 0.05, (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / 0.8) ** 1.5, 0.11, 0.2)

# a little room on the bed and the bells
wet = np.zeros_like(bed)
for dl, g in [(0.031, 0.22), (0.047, 0.17), (0.071, 0.12), (0.113, 0.08)]:
    k = int(dl * SR); wet[k:] += (bed + fx * 0.4)[:-k][:, ::-1] * g
wet[int((LAST + 0.02) * SR):int((T['pan3'] - 0.02) * SR)] *= 0.25                    # keep the sulk dry
mix = bed + fx + wet
mix[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))[:, None]
mix = np.tanh(mix * 1.9)                                                            # gentle ceiling
mix *= 0.80 / np.max(np.abs(mix))
out = sys.argv[1] if len(sys.argv) > 1 else 'video/out/awake.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('wrote', out)
