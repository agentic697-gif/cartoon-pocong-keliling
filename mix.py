"""Kit level lock: music at 50% of voice gated RMS (-6 dB), SFX at 50% or less, peaks capped."""
import numpy as np, subprocess, wave
SR = 48000; N = int(1352 / 30 * SR)
def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy(); out = np.zeros(N, np.float32)
    out[:min(N, len(v))] = v[:N]; return out
def gated_rms(x):
    hop = SR // 10
    frames = [np.sqrt(np.mean(x[i:i+hop] ** 2)) for i in range(0, len(x) - hop, hop)]
    frames = np.array(frames); gate = frames > frames.max() * 0.08
    return float(np.sqrt(np.mean(frames[gate] ** 2))) if gate.any() else float(np.sqrt(np.mean(x ** 2)))
voice, music, sfx = load("voice.mp3"), load("music.wav"), load("sfx.wav")
vr = gated_rms(voice)
music *= (0.5 * vr) / gated_rms(music)
sfx *= (0.5 * vr) / gated_rms(sfx)
cap = 0.7 * np.abs(voice).max()
if np.abs(sfx).max() > cap: sfx *= cap / np.abs(sfx).max()
print(f"voice gated RMS {vr:.4f} | music {20*np.log10(gated_rms(music)/vr):.1f} dB | sfx {20*np.log10(gated_rms(sfx)/vr):.1f} dB, sfx peak {np.abs(sfx).max():.3f} vs voice peak {np.abs(voice).max():.3f}")
mix = voice + music + sfx
peak = np.abs(mix).max()
if peak > 0.89: mix *= 0.89 / peak
fade = int(0.05 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("mix_raw.wav ok", len(pcm) / SR)
