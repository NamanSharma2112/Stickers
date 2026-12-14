"""Synthesizes the 8 s sound track (stdlib only). Events match the beats in scene.html."""
import math, random, struct, wave, sys

SR = 48000
DUR = 8.0
N = int(SR * DUR)
L = [0.0] * N
R = [0.0] * N
rnd = random.Random(7)

def add(t0, samples, pan=0.0, vol=1.0):
    i0 = round(t0 * SR)  # attack sample = round(event_seconds * sample_rate)
    gl = vol * math.cos((pan + 1) * math.pi / 4)
    gr = vol * math.sin((pan + 1) * math.pi / 4)
    for k, s in enumerate(samples):
        i = i0 + k
        if i >= N:
            break
        L[i] += s * gl
        R[i] += s * gr

def tone(f0, f1, dur, wave_='sine', attack=0.004):
    n = int(dur * SR)
    out = []
    ph = 0.0
    for k in range(n):
        u = k / n
        f = f0 * (f1 / f0) ** (u / 0.7 if u < 0.7 else 1)
        ph += 2 * math.pi * f / SR
        if wave_ == 'sine': v = math.sin(ph)
        elif wave_ == 'square': v = 1.0 if math.sin(ph) > 0 else -1.0
        elif wave_ == 'triangle': v = 2 / math.pi * math.asin(math.sin(ph))
        else: v = math.sin(ph)
        a = min(1.0, k / (attack * SR))
        out.append(v * a * math.exp(-5.5 * u))
    return out

def tick(dur=0.012, bright=1.0):
    n = int(dur * SR)
    prev = 0.0
    out = []
    for k in range(n):
        x = rnd.uniform(-1, 1)
        y = x - prev * (0.6 if bright < 1 else 0.0)
        prev = x
        out.append(y * math.exp(-6 * k / n))
    return out

def mix(*parts):
    n = max(len(p) for p in parts)
    return [sum(p[i] if i < len(p) else 0 for p in parts) for i in range(n)]

def scale(p, g):
    return [x * g for x in p]

def slap(t, pitch=1.0, pan=0.0, vol=1.0):
    add(t, mix(scale(tone(520 * pitch, 190 * pitch, 0.14), 0.5), scale(tick(0.01), 0.25)), pan, vol)

def pop(t, pitch=1.0, pan=0.0, vol=1.0):
    add(t, scale(tone(420 * pitch, 980 * pitch, 0.12), 0.38), pan, vol)

# beats
slap(0.20, 0.85, 0.05)                       # hero lands
for t, p, pan in [(1.30, 1.0, 0.45), (1.45, 1.12, 0.55), (1.60, 1.26, -0.3), (1.75, 1.42, 0.1)]:
    slap(t, p, pan, 0.75)                    # four quick lands, climbing
add(3.10, scale(tick(0.008, 0.5), 0.2), 0.1)  # press
add(3.20, mix(scale(tick(0.014), 0.55), scale(tone(420, 980, 0.12), 0.45)), 0.1)  # click + pop
add(3.26, scale(tone(1320, 1340, 0.22, 'triangle'), 0.16), 0.1)                   # sparkle
add(3.98, scale(tone(300, 520, 0.09), 0.22), 0.4)                                 # grab
add(4.62, scale(tone(500, 900, 0.07), 0.12), 0.4)                                 # throw
add(5.40, mix(scale(tone(170, 70, 0.18), 0.7), scale(tick(0.012), 0.3)), 0.4)      # landing thud
add(5.43, scale(tone(1760, 1780, 0.18, 'triangle'), 0.1), 0.5)
add(5.60, mix(scale(tone(660, 660, 0.07, 'square'), 0.12), scale(tick(0.012), 0.35)), 0.5)  # pixel click
add(5.67, scale(tone(990, 990, 0.09, 'square'), 0.12), 0.5)
for k in range(6):                                                                # pixels scatter
    add(5.70 + k * 0.045, scale(tone(1200 + k * 160, 1300 + k * 160, 0.04, 'square'), 0.05), -0.4 + 0.3 * k * 0.5)
# end card: low thud under the wordmark, then a chime on the pill
add(6.45, scale(tone(140, 80, 0.22), 0.5), -0.1)
add(6.95, mix(scale(tone(880, 900, 0.3, 'triangle'), 0.22), scale(tone(1320, 1340, 0.36, 'triangle'), 0.16)), 0.0)
# final hop, a rising five-note run
for k, f in enumerate([523, 587, 659, 784, 880]):
    pop(7.0 + k * 0.1, f / 523, -0.6 + 0.3 * k, 0.45)

# short fade at the end; normalise to -3 dBFS peak
fade = int(0.25 * SR)
for i in range(fade):
    g = i / fade
    L[N - 1 - i] *= g
    R[N - 1 - i] *= g
peak = max(max(abs(x) for x in L), max(abs(x) for x in R)) or 1
g = 0.708 / peak
out = sys.argv[1] if len(sys.argv) > 1 else 'video/out/audio.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b''.join(struct.pack('<hh', int(L[i] * g * 32767), int(R[i] * g * 32767)) for i in range(N)))
print('wrote', out, f'peak scale {g:.2f}')
