"""Synthesise the sound effects and ambient music bed for the Aasman Neela Short.

Everything is generated procedurally with numpy (no samples, no network), so the
result is reproducible and license-free. Output: remotion-composer/public/aasman/.

    python projects/aasman-neela-kyun/make_audio.py
"""
from pathlib import Path
import wave

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parents[2] / "remotion-composer" / "public" / "aasman"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def env_ad(n, attack, decay_tau):
    x = np.arange(n) / SR
    a = np.clip(x / max(attack, 1e-4), 0, 1)
    return a * np.exp(-np.maximum(x - attack, 0) / decay_tau)


def lowpass(x, cutoff):
    """One-pole lowpass; cutoff may be an array (time-varying)."""
    cutoff = np.broadcast_to(cutoff, x.shape)
    alpha = 1 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha[i] * (x[i] - acc)
        y[i] = acc
    return y


def bell(freq, dur=1.2, tau=0.35):
    tt = t(dur)
    partials = [(1, 1.0), (2.76, 0.45), (5.4, 0.2), (8.93, 0.08)]
    s = sum(a * np.sin(2 * np.pi * freq * m * tt) * np.exp(-tt * m / (tau * 3)) for m, a in partials)
    return s * env_ad(len(tt), 0.002, tau)


def sweep(f0, f1, dur, curve=2.0):
    tt = t(dur)
    f = f0 + (f1 - f0) * (tt / dur) ** curve
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def whoosh(dur=0.7, lo=300, hi=4000, peak=0.45):
    n = int(dur * SR)
    x = np.arange(n) / n
    shape = np.where(x < peak, x / peak, (1 - x) / (1 - peak)) ** 2
    cutoff = lo + (hi - lo) * shape
    return lowpass(rng.standard_normal(n), cutoff) * shape * 2.2


def place(sig, total, at):
    out = np.zeros(total)
    i = int(at * SR)
    out[i:i + len(sig)] += sig[: max(0, total - i)]
    return out


def save(name, sig, gain=0.9):
    sig = np.asarray(sig, dtype=np.float64)
    peak = np.max(np.abs(sig)) or 1.0
    sig = sig / peak * gain
    fade = min(len(sig), int(0.01 * SR))
    sig[-fade:] *= np.linspace(1, 0, fade)
    data = (np.clip(sig, -1, 1) * 32767).astype("<i2")
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    print("wrote", name, round(len(sig) / SR, 2), "s")


def note(n):  # MIDI -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


# --- Sound effects ---------------------------------------------------------
pop = sweep(900, 180, 0.16, 0.6) * env_ad(int(0.16 * SR), 0.002, 0.05)
boing_t = t(0.5)
boing = np.sin(2 * np.pi * np.cumsum(220 + 60 * np.sin(2 * np.pi * 9 * boing_t) * np.exp(-boing_t * 5)) / SR)
boing *= env_ad(len(boing_t), 0.005, 0.15)
save("pop_boing", place(pop, len(boing), 0) + 0.6 * boing)

save("whoosh", whoosh(0.7), 0.8)
save("whoosh_deep", whoosh(1.1, 120, 1800, 0.55), 0.9)
save("whoosh_warm", whoosh(0.9, 200, 2400, 0.5), 0.75)

wind_n = int(6.6 * SR)
wind_mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * np.arange(wind_n) / SR)
wind = lowpass(rng.standard_normal(wind_n), 500) * wind_mod
wind *= np.minimum(1, np.minimum(np.arange(wind_n), wind_n - np.arange(wind_n)) / (0.8 * SR))
save("wind", wind, 0.6)

sh_t = t(1.4)
shimmer = sum(np.sin(2 * np.pi * f * sh_t + rng.uniform(0, 6)) for f in rng.uniform(2500, 6500, 14))
shimmer *= (0.5 + 0.5 * np.sin(2 * np.pi * 14 * sh_t)) * np.minimum(1, sh_t / 1.0) * np.exp(-np.maximum(sh_t - 1.0, 0) * 10)
save("shimmer", shimmer, 0.5)

# Seven-note glockenspiel arpeggio, one note per rainbow colour (0.2 s apart).
arp_notes = [84, 86, 88, 91, 93, 96, 98]
arp = np.zeros(int(2.8 * SR))
for i, n in enumerate(arp_notes):
    arp += place(bell(note(n), 1.4, 0.4), len(arp), i * 0.2)
save("chimes", arp, 0.75)

hum_t = t(2.0)
hum_env = np.minimum(1, hum_t / 0.3) * np.minimum(1, (2.0 - hum_t) / 0.6)
low_hum = (np.sin(2 * np.pi * 110 * hum_t + 2 * np.sin(2 * np.pi * 1.2 * hum_t))
           + 0.3 * np.sin(2 * np.pi * 220 * hum_t)) * hum_env
save("hum_low", low_hum, 0.6)
high_hum = (np.sin(2 * np.pi * 523 * hum_t + 1.5 * np.sin(2 * np.pi * 7 * hum_t))
            * (0.7 + 0.3 * np.sin(2 * np.pi * 10 * hum_t))) * hum_env
save("hum_high", high_hum, 0.45)

laser = sweep(1800, 300, 0.55, 0.7) * env_ad(int(0.55 * SR), 0.01, 0.25) + 0.3 * whoosh(0.55, 800, 5000, 0.3)
save("laser", laser, 0.6)

ping = bell(note(100), 0.5, 0.12)
save("ping", ping, 0.5)

thump_t = t(0.4)
thump = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-thump_t * 8) + 45) / SR) * np.exp(-thump_t * 9)
impact = place(thump, int(1.6 * SR), 0) + 0.3 * place(whoosh(0.25, 2000, 7000, 0.1), int(1.6 * SR), 0) \
    + 0.7 * place(bell(note(88), 1.5, 0.45), int(1.6 * SR), 0.03)
save("impact_ding", impact, 0.85)

sw_t = t(7.0)
swell = sum(np.sin(2 * np.pi * note(n) * sw_t) for n in [60, 67, 72, 76, 79]) / 5
swell += 0.25 * lowpass(rng.standard_normal(len(sw_t)), 900 + 2000 * sw_t / 7)
swell *= (sw_t / 7) ** 1.6 * np.minimum(1, (7.0 - sw_t) / 0.8)
save("swell", swell, 0.55)

succ = place(bell(note(88), 1.2, 0.3), int(1.6 * SR), 0) + place(bell(note(95), 1.2, 0.4), int(1.6 * SR), 0.12)
save("success", succ, 0.7)

desc_t = t(5.0)
desc = np.sin(2 * np.pi * np.cumsum(np.linspace(392, 196, len(desc_t))) / SR)
desc = (desc + 0.3 * np.sin(2 * np.pi * np.cumsum(np.linspace(588, 294, len(desc_t))) / SR))
desc *= np.minimum(1, desc_t / 0.8) * np.minimum(1, (5.0 - desc_t) / 1.2)
save("sunset_tone", desc, 0.45)

ui = place(pop, int(1.8 * SR), 0) + 0.8 * place(bell(note(91), 1.2, 0.3), int(1.8 * SR), 0.06) \
    + 0.8 * place(bell(note(96), 1.4, 0.4), int(1.8 * SR), 0.22)
save("cta_bell", ui, 0.75)

# --- Music bed: soft, curious ambient pads + gentle plucks (70 s) ----------
DUR = 70.0
total = int(DUR * SR)
music = np.zeros(total)
chords = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]]  # Cmaj7 Am7 Fmaj7 G
bar = 4.0
for k in range(int(DUR / bar) + 1):
    ch = chords[k % 4]
    seg_t = t(bar + 1.5)
    env = np.minimum(1, seg_t / 1.2) * np.minimum(1, np.maximum(bar + 1.5 - seg_t, 0) / 1.5)
    pad = sum(np.sin(2 * np.pi * note(n) * seg_t) + 0.25 * np.sin(2 * np.pi * note(n) * 2.003 * seg_t) for n in ch)
    music += place(pad * env * 0.18, total, k * bar)
    for j in range(8):  # gentle plucks on chord tones
        if rng.random() < 0.55:
            n = ch[rng.integers(0, 4)] + 24
            music += place(bell(note(n), 0.9, 0.22) * 0.12, total, k * bar + j * 0.5)
music = lowpass(music, 3500)
music *= np.minimum(1, np.arange(total) / (1.5 * SR))
save("music", music, 0.8)
