"""Synthesized horror music bed + SFX stems for Pocong Keliling (kit Cartoon Style).
Writes music.wav and sfx.wav only; mix.py locks levels to the voice (kit rule)."""
import numpy as np, wave

SR = 48000
DUR = 1352 / 30
N = int(DUR * SR)
rng = np.random.default_rng(13)
F = lambda f: f / 30

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (fr / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def hp_fast(x, cutoff):
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (fr / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)
midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music: slow minor gamelan-ish plucks + low drone ----------------
music = np.zeros(N, np.float32)
def pluck(f, dur=1.4, bright=0.45):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1.003 * k) * t) / (k + 1) for k in range(5))
    return (s * np.minimum(1, t / 0.004) * np.exp(-t / (dur * 0.42))).astype(np.float32)
def pad(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.004 * np.sin(2 * np.pi * 4.3 * t)
        s += sum(np.sin((k + 1) * ph) / (k + 1) ** 1.6 for k in range(6))
    a = np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 0.6).clip(0)
    return lp_fast((s * a).astype(np.float32), 1100) / len(fs)

REVEAL = F(1186)  # "Di amplop itu tertulis namanya sendiri."
prog = [(45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62]), (40, [52, 56, 59])]  # Am F G E, low
bar_dur = 3.4; tt = 0.0; bar = 0
melody = [69, 0, 67, 64, 65, 0, 64, 0, 62, 0, 64, 67, 64, 0, 0, 0]
while tt < REVEAL:
    root, ch = prog[bar % 4]
    place(music, pad([midi(m - 12) for m in ch], bar_dur * 1.02), tt, 0.16)
    place(music, pluck(midi(root), 2.2, 0.35), tt, 0.5)
    place(music, pluck(midi(root + 7), 1.8, 0.3), tt + bar_dur / 2, 0.3)
    for k in range(4):
        m = melody[(bar * 4 + k) % len(melody)]
        if m: place(music, pluck(midi(m), 1.5, 0.5), tt + k * bar_dur / 4, 0.22)
    bar += 1; tt += bar_dur
i0 = int((REVEAL - 0.06) * SR); music[i0:] *= np.linspace(1, 0, N - i0) ** 6
# cold drone after the reveal to the end
dn = N - int(REVEAL * SR); td = np.arange(dn) / SR
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td) + 0.34 * np.sin(2 * np.pi * 110.6 * td))
drone *= np.minimum(1, td / 1.4) * np.linspace(1, 0.25, dn)
place(music, lp_fast(drone.astype(np.float32), 500), REVEAL, 0.14)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def thunk(f0=80, d=0.32):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.5 * np.exp(-t * 40))) * np.exp(-t * 13)
            + lp_fast(noise(d), 1000) * np.exp(-t * 28) * 0.5).astype(np.float32)
def knock():
    n = int(0.22 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 165 * t) * np.exp(-t * 34) + hp_fast(noise(0.22), 900) * np.exp(-t * 60) * 0.7).astype(np.float32)
def bell(d=2.6, f0=523):
    n = int(d * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f0 * k * t) * np.exp(-t * (1.1 + k * 0.5)) / k for k in (1, 2.02, 2.94, 4.2)).astype(np.float32) * 0.5
def howl(d=2.4):
    n = int(d * SR); t = np.arange(n) / SR
    f = 420 + 260 * np.sin(np.pi * np.minimum(1, t / d * 1.15)) ** 1.5
    ph = np.cumsum(f) / SR
    s = np.sin(2 * np.pi * ph) + 0.35 * np.sin(4 * np.pi * ph) + 0.12 * np.sin(6 * np.pi * ph)
    env = np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.5).clip(0)
    return lp_fast((s * env).astype(np.float32), 2400) * 0.55
def whoosh(d=0.55):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1600) * np.sin(np.pi * t / d) ** 2 * 0.7).astype(np.float32)
def scrape(d=1.1):
    n = int(d * SR); t = np.arange(n) / SR
    s = noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)) * np.sin(np.pi * t / d)
    return hp_fast(lp_fast(s, 5200), 1400) * 0.8
def sting():
    n = int(2.2 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.4) * 1.25
    hit = lp_fast(noise(2.2), 850) * np.exp(-t * 6) * 0.85
    stab = pad([midi(45), midi(48), midi(51), midi(57)], 1.6)
    s = low + hit; s[: len(stab)] += stab * 2.6 * np.exp(-np.arange(len(stab)) / SR * 1.8)
    return s.astype(np.float32)
def crickets(d):
    n = int(d * SR); t = np.arange(n) / SR
    chirp = (np.sin(2 * np.pi * 4300 * t) * (np.mod(t * 13, 1) < 0.32) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t)))
    return hp_fast(chirp.astype(np.float32), 3000) * 0.16
def wind(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 700) * (0.45 + 0.35 * np.sin(2 * np.pi * 0.09 * t) ** 2)).astype(np.float32)
def buzz(d):
    n = int(d * SR); t = np.arange(n) / SR
    gate = (rng.random(n) < 0.86).astype(np.float32)
    gate = np.convolve(gate, np.ones(240) / 240, "same")
    return (np.sin(2 * np.pi * 120 * t) * gate * 0.24 + hp_fast(noise(d), 5000) * gate * 0.05).astype(np.float32)

place(sfx, crickets(DUR), 0, 0.8)
place(sfx, wind(DUR), 0, 0.32)
# soft hop landings in the travelling shots
for a, b in [(6, 140), (240, 282), (400, 494), (576, 676), (686, 798), (806, 836), (916, 946), (954, 1026), (1238, 1344)]:
    f = a
    while f < b:
        place(sfx, thunk(72, 0.26), F(f), 0.42); f += 18  # hop period ~ pi/0.34 frames
place(sfx, whoosh(0.7), F(46), 0.5)                    # hook pull-back
place(sfx, whoosh(0.45), F(150), 0.4)                  # envelope insert
for k in range(3): place(sfx, bell(2.8, 392 if k % 2 else 523), F(330) + k * 1.05, 0.62)  # lonceng masjid
place(sfx, scrape(1.5), F(512), 0.75)                  # warung shutter
place(sfx, thunk(58, 0.5), F(556), 1.0)
for k, fr in enumerate([596, 612, 630, 646]): place(sfx, thunk(64, 0.4), F(fr), 0.95)     # doors slam
place(sfx, howl(2.6), F(742), 0.8)                     # anjing melolong
for fr in [880, 895, 910]: place(sfx, knock(), F(fr), 1.0)  # ketuk tiga kali
place(sfx, whoosh(0.5), F(954), 0.4)
place(sfx, buzz(F(1231) - F(1116)), F(1116), 0.8)      # flickering lamp
place(sfx, whoosh(0.4), F(1120), 0.45)                 # envelope lifted
place(sfx, sting(), REVEAL, 0.95)                      # reveal

for name, buf in [("music.wav", music), ("sfx.wav", sfx)]:
    peak = np.abs(buf).max()
    if peak > 0.95: buf = buf * (0.95 / peak)
    pcm = (np.clip(buf, -1, 1) * 32767).astype(np.int16)
    with wave.open(name, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(name, "peak", round(float(np.abs(buf).max()), 3))
