"""Generate 100% copyright-free procedural documentary BGM beds (MP3, -18 LUFS).

Usage:
  python scripts/generate_bgm.py --preset desert_history_calm --duration 60 --out public/audio/bgm/desert_history_calm.mp3
  python scripts/generate_bgm.py --preset dramatic_tension_pulse --duration 60 --out public/audio/bgm/dramatic_tension_pulse.mp3
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100


def lowpass_simple(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    """Single-pole IIR low-pass filter using numpy FFT for clean warmth."""
    freqs = np.fft.rfftfreq(len(x), d=1.0 / SR)
    spec = np.fft.rfft(x)
    response = 1.0 / np.sqrt(1.0 + (freqs / cutoff_hz) ** 4)
    return np.fft.irfft(spec * response, n=len(x))


def make_desert_history_calm(duration: float, seed: int = 7) -> np.ndarray:
    """Warm atmospheric historical bed (D Hijaz-inspired modal drone + soft plucked notes)."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.linspace(0.0, duration, n, endpoint=False)

    # Warm bowed low drone (D2 + A2 + soft D3) with slow organic breathing
    breath1 = 0.55 + 0.45 * np.sin(2 * np.pi * (t / 12.0))
    breath2 = 0.50 + 0.50 * np.sin(2 * np.pi * (t / 17.0) + 1.1)
    drone = (
        0.38 * np.sin(2 * np.pi * 73.42 * t)
        + 0.22 * np.sin(2 * np.pi * 110.00 * t + 0.3) * breath1
        + 0.14 * np.sin(2 * np.pi * 146.83 * t + 0.7) * breath2
        + 0.06 * np.sin(2 * np.pi * 220.00 * t) * breath1
    )

    # Subtle Hijaz modal plucked resonances (D4, Eb4, F#4, G4, A4) spaced gently
    scale = [293.66, 311.13, 369.99, 392.00, 440.00, 293.66]
    plucks = np.zeros(n, dtype=np.float64)
    step = 2.5
    cur = 0.8
    idx = 0
    while cur < duration - 3.0:
        f0 = scale[idx % len(scale)]
        start = int(cur * SR)
        dur_note = min(3.4, duration - cur)
        ln = int(dur_note * SR)
        nt = np.linspace(0.0, dur_note, ln, endpoint=False)
        env = (1.0 - np.exp(-nt * 28.0)) * np.exp(-nt * 1.45)
        tone = (
            0.70 * np.sin(2 * np.pi * f0 * nt)
            + 0.22 * np.sin(2 * np.pi * f0 * 2.0 * nt) * np.exp(-nt * 2.5)
            + 0.08 * np.sin(2 * np.pi * f0 * 3.0 * nt) * np.exp(-nt * 4.0)
        )
        plucks[start : start + ln] += 0.13 * env * tone
        cur += step + float(rng.uniform(0.3, 1.4))
        idx += int(rng.integers(1, 3))

    # Very subtle warm air texture
    noise = lowpass_simple(rng.normal(0.0, 0.012, n), cutoff_hz=420.0)
    mix = lowpass_simple(drone + plucks, cutoff_hz=1800.0) + noise

    # Seamless crossfade loop edges (2s fade)
    fade = int(min(2.0, duration * 0.1) * SR)
    ramp = np.linspace(0.0, 1.0, fade)
    mix[:fade] *= ramp
    mix[-fade:] *= ramp[::-1]

    # Subtle stereo width via gentle phase/delay offset
    left = mix
    right = np.roll(mix, int(0.004 * SR)) * 0.98
    stereo = np.stack([left, right], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-9
    return (stereo / peak) * 0.82


def make_dramatic_tension_pulse(duration: float, seed: int = 19) -> np.ndarray:
    """Subtle documentary tension bed (deep C minor pulse + muted rhythmic tick)."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    t = np.linspace(0.0, duration, n, endpoint=False)

    # Deep dark cinematic pad (C2 + G2 + Eb3 swell)
    swell = 0.55 + 0.45 * np.sin(2 * np.pi * (t / 10.0) - np.pi / 2)
    pad = (
        0.42 * np.sin(2 * np.pi * 65.41 * t)
        + 0.24 * np.sin(2 * np.pi * 98.00 * t + 0.5)
        + 0.14 * np.sin(2 * np.pi * 155.56 * t) * swell
        + 0.08 * np.sin(2 * np.pi * 196.00 * t + 0.9) * swell
    )

    # Soft documentary heartbeat pulse at 80 BPM (every 0.75s)
    pulse = np.zeros(n, dtype=np.float64)
    beat_sec = 0.75
    k = 0
    while k * beat_sec < duration - 0.5:
        start = int(k * beat_sec * SR)
        ln = min(int(0.45 * SR), n - start)
        bt = np.linspace(0.0, ln / SR, ln, endpoint=False)
        accent = 1.0 if (k % 4 == 0) else 0.48
        # Sub thump
        freq_sweep = 62.0 + 38.0 * np.exp(-bt * 18.0)
        phase = 2 * np.pi * np.cumsum(freq_sweep) / SR
        thump = np.sin(phase) * np.exp(-bt * 9.5) * accent * 0.26
        # Muted woody clock tick on off-beats
        tick = np.sin(2 * np.pi * 880.0 * bt) * np.exp(-bt * 55.0) * (0.045 if k % 2 == 1 else 0.02)
        pulse[start : start + ln] += thump + tick
        k += 1

    air = lowpass_simple(rng.normal(0.0, 0.01, n), cutoff_hz=320.0)
    mix = lowpass_simple(pad + pulse, cutoff_hz=1500.0) + air

    fade = int(min(1.5, duration * 0.1) * SR)
    ramp = np.linspace(0.0, 1.0, fade)
    mix[:fade] *= ramp
    mix[-fade:] *= ramp[::-1]

    left = mix
    right = np.roll(mix, int(0.003 * SR)) * 0.98
    stereo = np.stack([left, right], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-9
    return (stereo / peak) * 0.82


PRESETS = {
    "desert_history_calm": make_desert_history_calm,
    "dramatic_tension_pulse": make_dramatic_tension_pulse,
}


def save_normalized(stereo: np.ndarray, out_path: Path, target_lufs: float = -18.0) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype(np.int16)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        with wave.open(str(tmp_wav), "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(pcm.tobytes())

        if shutil.which("ffmpeg"):
            codec = ["-c:a", "libmp3lame", "-b:a", "192k"] if out_path.suffix.lower() == ".mp3" else ["-c:a", "pcm_s16le"]
            subprocess.run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-y",
                    "-i",
                    str(tmp_wav),
                    "-af",
                    f"loudnorm=I={target_lufs}:TP=-2.0:LRA=9",
                    "-ar",
                    "44100",
                    *codec,
                    str(out_path),
                ],
                check=True,
            )
        else:
            if out_path.suffix.lower() != ".wav":
                raise RuntimeError(
                    f"FFmpeg is required to encode {out_path.suffix} output ('{out_path}'). "
                    "Install FFmpeg in PATH or use a .wav output filename."
                )
            shutil.copy(tmp_wav, out_path)
    finally:
        tmp_wav.unlink(missing_ok=True)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--preset", choices=sorted(PRESETS.keys()), required=True)
    ap.add_argument("--duration", type=float, default=60.0)
    ap.add_argument("--lufs", type=float, default=-18.0)
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    audio = PRESETS[args.preset](args.duration, seed=args.seed)
    save_normalized(audio, args.out, target_lufs=args.lufs)
    print(f"Generated {args.out} ({args.out.stat().st_size} bytes, preset={args.preset}, {args.duration:.1f}s)")


if __name__ == "__main__":
    main()
