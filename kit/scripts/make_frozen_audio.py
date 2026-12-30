#!/usr/bin/env python3
"""Generate zero-cost commercial narration (Kokoro ONNX), exact word timings,
procedural SFX, and evolving dark ambient tension bed for src/films/frozen.

Uses:
  - am_michael for the energetic narrator
  - bm_lewis (pitch/EQ shaped subtle whisper) for the silhouette's line
  - Procedural numpy/scipy synthesis for all SFX + ambient bed
  - Two-pass FFmpeg loudnorm mastering to -14 LUFS, -1.0 dBTP
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal
from kokoro_onnx import Kokoro

KIT = Path(__file__).resolve().parents[1]
FILM_SRC = KIT / 'src/films/frozen'
FILM_PUB = KIT / 'public/frozen'
SFX_DIR = FILM_PUB / 'sfx'
FILM_SRC.mkdir(parents=True, exist_ok=True)
SFX_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = '/home/antigravity/.kokoro/kokoro-v1.0.onnx'
VOICES_PATH = '/home/antigravity/.kokoro/voices-v1.0.bin'
SR = 24000  # Kokoro native sample rate

# Lines: (spoken_text, display_tokens, voice, speed, pause_after_s, is_whisper)
# display_tokens maps nicely to exact bold captions (e.g. "59:59", "00:42:10", "12:00 PM")
SCRIPT_LINES = [
    ("Noon.", [("12:00", ""), ("PM.", "")], "am_michael", 1.15, 0.16, False),
    ("Rain freezes mid-air.", [("Rain", ""), ("freezes", ""), ("mid-air", ".")], "am_michael", 1.24, 0.12, False),
    ("Your coffee stops inches from the floor.", [("Your", ""), ("coffee", ""), ("stops", ""), ("inches", ""), ("from", ""), ("the", ""), ("floor", ".")], "am_michael", 1.26, 0.12, False),
    ("Above your wrist, red numbers glow: fifty-nine, fifty-nine.", [("Above", ""), ("your", ""), ("wrist,", ""), ("red", ""), ("numbers", ""), ("glow:", ""), ("59:59", ".")], "am_michael", 1.24, 0.18, False),
    ("Time stopped for one hour, only for you.", [("Time", ""), ("stopped", ""), ("for", ""), ("1", ""), ("HOUR", "—"), ("only", ""), ("for", ""), ("YOU", ".")], "am_michael", 1.25, 0.22, False),

    # Act 1: Fun / Wish
    ("Day one, you weave past frozen crowds.", [("Day", ""), ("1,", ""), ("you", ""), ("weave", ""), ("past", ""), ("frozen", ""), ("crowds", ".")], "am_michael", 1.28, 0.10, False),
    ("Day four, you grab answers off the teacher's desk.", [("Day", ""), ("4,", ""), ("you", ""), ("grab", ""), ("answers", ""), ("off", ""), ("the", ""), ("desk", ".")], "am_michael", 1.30, 0.10, False),
    ("Day seven, steak in a five-star restaurant.", [("Day", ""), ("7,", ""), ("five-star", ""), ("steak", ""), ("for", ""), ("free", ".")], "am_michael", 1.28, 0.10, False),
    ("Day ten, you sit on a billionaire's rooftop.", [("Day", ""), ("10,", ""), ("a", ""), ("billionaire's", ""), ("rooftop", ".")], "am_michael", 1.28, 0.14, False),
    ("No rules. No witnesses. You're untouchable.", [("No", ""), ("rules.", ""), ("No", ""), ("witnesses.", ""), ("UNTOUCHABLE", ".")], "am_michael", 1.24, 0.26, False),

    # Act 2: Too Much / Escalation
    ("Then Day forty hits.", [("Then", ""), ("Day", ""), ("40", ""), ("hits", ".")], "am_michael", 1.20, 0.16, False),
    ("You glance in the mirror, and freeze.", [("You", ""), ("check", ""), ("the", ""), ("mirror", "—"), ("and", ""), ("freeze", ".")], "am_michael", 1.22, 0.18, False),
    ("Grey hair?", [("Grey", ""), ("HAIR", "?")], "am_michael", 1.10, 0.22, False),
    ("Every frozen hour still ages your body.", [("Every", ""), ("frozen", ""), ("hour", ""), ("still", ""), ("AGES", ""), ("you", ".")], "am_michael", 1.22, 0.14, False),
    ("Forty stolen hours crept onto your face.", [("40", ""), ("extra", ""), ("hours", ""), ("stole", ""), ("your", ""), ("youth", ".")], "am_michael", 1.24, 0.14, False),
    ("Worse, your red timer starts glitching.", [("Worse", "—"), ("the", ""), ("timer", ""), ("starts", ""), ("GLITCHING", ".")], "am_michael", 1.20, 0.28, False),

    # Act 3: Dark Twist / Cliffhanger
    ("Day forty-one. Twelve-oh-four PM.", [("Day", ""), ("41.", ""), ("12:04", ""), ("PM", ".")], "am_michael", 1.14, 0.18, False),
    ("The entire city is dead still.", [("The", ""), ("whole", ""), ("city", ""), ("is", ""), ("dead", ""), ("still", ".")], "am_michael", 1.16, 0.22, False),
    ("Then behind you, in the alley.", [("Then", ""), ("behind", ""), ("you,", ""), ("in", ""), ("the", ""), ("alley", "...")], "am_michael", 1.14, 0.30, False),
    ("Slow footsteps echo.", [("Slow", ""), ("footsteps", ""), ("ECHO", ".")], "am_michael", 1.06, 0.48, False),
    ("A dark silhouette steps from the fog.", [("A", ""), ("dark", ""), ("silhouette", ""), ("steps", ""), ("out", ".")], "am_michael", 1.12, 0.18, False),
    ("On their wrist glows zero, forty-two, ten.", [("Their", ""), ("wrist", ""), ("glows:", ""), ("00:42:10", ".")], "am_michael", 1.10, 0.32, False),
    ("Took you forty days to notice me.", [("Took", ""), ("you", ""), ("40", ""), ("days", ""), ("to", ""), ("notice", ""), ("me", ".")], "bm_lewis", 0.92, 0.42, True),

    # Outro Comment Bait
    ("Day one with one frozen hour,", [("Day", ""), ("1", ""), ("with", ""), ("1", ""), ("frozen", ""), ("hour", "—")], "am_michael", 1.24, 0.12, False),
    ("what's the first thing you do? Be honest.", [("what's", ""), ("the", ""), ("first", ""), ("thing", ""), ("you", ""), ("do?", ""), ("Be", ""), ("honest", ".")], "am_michael", 1.22, 0.38, False),
]


def trim_silence(y: np.ndarray, thr=0.012, pad=int(0.03 * SR)) -> np.ndarray:
    idx = np.where(np.abs(y) > thr)[0]
    if len(idx) == 0:
        return y
    i0 = max(0, idx[0] - pad)
    i1 = min(len(y), idx[-1] + pad)
    return y[i0:i1]


def whisper_effect(y: np.ndarray, sr: int) -> np.ndarray:
    """Shape bm_lewis into an eerie deep close-mic ominous whisper (still crisp & intelligible)."""
    # Slight pitch-down via resampling + gentle breathy high-mid boost
    # Resample 1.06x longer then preserve clarity
    new_len = int(len(y) * 1.07)
    y_low = signal.resample(y, new_len).astype(np.float32)
    # High-pass to remove mud, add subtle eerie comb/slap echo
    sos_hp = signal.butter(2, 130, btype='highpass', fs=sr, output='sos')
    y_hp = signal.sosfilt(sos_hp, y_low)
    # Gentle low-shelf weight + presence
    sos_bp = signal.butter(2, [900, 4200], btype='bandpass', fs=sr, output='sos')
    air = signal.sosfilt(sos_bp, y_hp) * 0.22
    # Add whisper noise modulated by envelope
    env = np.abs(signal.hilbert(y_hp))
    env = signal.sosfilt(signal.butter(1, 25, btype='lowpass', fs=sr, output='sos'), env)
    rng = np.random.default_rng(7)
    breath = signal.sosfilt(signal.butter(2, [1500, 6000], btype='bandpass', fs=sr, output='sos'), rng.standard_normal(len(y_hp)))
    out = y_hp * 0.92 + air + breath * env * 0.35
    # Short haunting alley reflection
    delay = int(0.11 * sr)
    delay2 = int(0.24 * sr)
    rev = np.zeros(len(out) + delay2 + 2000, dtype=np.float32)
    rev[:len(out)] += out
    rev[delay:delay + len(out)] += out * 0.20
    rev[delay2:delay2 + len(out)] += out * 0.09
    mx = np.max(np.abs(rev)) + 1e-6
    return (rev / mx * 0.88).astype(np.float32)


def generate_voice():
    print("Loading Kokoro ONNX...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    chunks = []
    words_out = []
    line_times = []
    t = 0.08  # tiny 80ms lead-in so frame 0 hits hard immediately
    chunks.append(np.zeros(int(t * SR), dtype=np.float32))

    # Align display tokens with clean proportional syllable/character weights inside each line's audio
    for i, (text, disp_tokens, voice, speed, pause_after, is_whisper) in enumerate(SCRIPT_LINES):
        samples, sr = kokoro.create(text, voice=voice, speed=speed, lang='en-us')
        assert sr == SR
        samples = trim_silence(samples.astype(np.float32))
        if is_whisper:
            samples = whisper_effect(samples, SR)
            # normalize to sit cleanly slightly softer & spookier than narrator
            rms = np.sqrt(np.mean(samples ** 2)) + 1e-6
            samples = samples * (0.145 / rms)
        else:
            rms = np.sqrt(np.mean(samples ** 2)) + 1e-6
            samples = samples * (0.175 / rms)
        # Soft clip safety
        samples = np.tanh(samples * 1.1) / 1.05

        dur = len(samples) / SR
        line_start = t
        line_end = t + dur
        line_times.append({"i": i, "text": text, "s": round(line_start, 3), "e": round(line_end, 3), "voice": voice})

        # Distribute word timestamps proportionally to word weight + internal punctuation pauses
        weights = []
        for w, p in disp_tokens:
            clean = re.sub(r'[^\w]', '', w)
            wt = max(2.2, len(clean) + (1.4 if any(ch.isdigit() for ch in clean) else 0))
            if p in ('.', '!', '?', '—', '...'):
                wt += 1.8
            elif p in (',', ':'):
                wt += 1.0
            weights.append(wt)
        total_wt = sum(weights)
        wt_acc = 0.0
        for (w, p), wt in zip(disp_tokens, weights):
            ws = line_start + (wt_acc / total_wt) * dur
            wt_acc += wt
            we = line_start + (wt_acc / total_wt) * dur
            words_out.append({
                "w": w,
                "s": round(ws, 3),
                "e": round(we, 3),
                "p": p,
            })

        chunks.append(samples)
        t += dur
        if pause_after > 0:
            chunks.append(np.zeros(int(pause_after * SR), dtype=np.float32))
            t += pause_after
        print(f"  [{i:02d}] {line_start:5.2f}s - {line_end:5.2f}s ({voice}): {text}")

    full_voice = np.concatenate(chunks)
    # Resample to 44.1 kHz mono wav for kit compatibility
    tmp_wav = FILM_PUB / 'voice_24k.wav'
    sf.write(tmp_wav, full_voice, SR)
    voice_out = FILM_PUB / 'voice.wav'
    subprocess.run([
        'ffmpeg', '-hide_banner', '-y', '-i', str(tmp_wav),
        '-ac', '1', '-ar', '44100',
        '-af', 'highpass=f=75,acompressor=threshold=-18dB:ratio=2.8:attack=5:release=60:makeup=2dB',
        str(voice_out)
    ], check=True, capture_output=True)
    tmp_wav.unlink(missing_ok=True)

    (FILM_SRC / 'words.json').write_text(json.dumps(words_out, indent=2), encoding='utf-8')
    (FILM_SRC / 'lines.json').write_text(json.dumps(line_times, indent=2), encoding='utf-8')
    print(f"Voice saved: {voice_out} ({t:.2f}s, {len(words_out)} caption words)")
    return t, line_times


# ------------------------------------------------------------------ Procedural SFX
SFX_SR = 44100


def write_sfx(name: str, y: np.ndarray):
    y = np.asarray(y, dtype=np.float32)
    mx = np.max(np.abs(y)) + 1e-6
    y = y / mx * 0.90
    p = SFX_DIR / f'{name}.wav'
    sf.write(p, y, SFX_SR)
    return p


def sfx_freeze_drop():
    """Massive cinematic time-freeze bass drop + reverse glass shimmer + sudden halt."""
    dur = 2.2
    n = int(dur * SFX_SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(1)
    # Sub drop 135Hz -> 34Hz
    f = 135 * np.exp(-t * 2.4) + 32
    phase = 2 * np.pi * np.cumsum(f) / SFX_SR
    sub = np.sin(phase) * np.exp(-t * 1.45)
    # Crisp initial metallic snap + high reverse shimmer fading into vacuum
    snap = signal.sosfilt(signal.butter(2, [1200, 6500], btype='bandpass', fs=SFX_SR, output='sos'), rng.standard_normal(n))
    snap *= np.exp(-t * 22) * 0.85
    shimmer = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t) + 0.3 * np.sin(2 * np.pi * 1760 * t))
    shimmer *= np.exp(-t * 3.8) * 0.14
    # Low rumble tail
    rumble = signal.sosfilt(signal.butter(2, 160, btype='lowpass', fs=SFX_SR, output='sos'), rng.standard_normal(n)) * np.exp(-t * 1.8) * 0.25
    y = np.tanh((sub * 1.1 + snap + shimmer + rumble) * 1.4)
    return write_sfx('freeze_drop', y)


def sfx_clock_tick_loop(duration: float):
    """Subtle crisp mechanical clock tick loop (1 tick/sec) that fades smoothly."""
    n = int(duration * SFX_SR)
    y = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(2)
    tick_len = int(0.045 * SFX_SR)
    tt = np.linspace(0, 0.045, tick_len, endpoint=False)
    for k, pos_s in enumerate(np.arange(0.0, duration - 0.08, 0.5)):
        idx = int(pos_s * SFX_SR)
        pitch = 2300 if k % 2 == 0 else 1850
        amp = 0.55 if k % 2 == 0 else 0.36
        click = (np.sin(2 * np.pi * pitch * tt) * 0.6 + np.sin(2 * np.pi * 850 * tt) * 0.4) * np.exp(-tt * 140)
        noise = signal.sosfilt(signal.butter(2, [1800, 7000], btype='bandpass', fs=SFX_SR, output='sos'), rng.standard_normal(tick_len)) * np.exp(-tt * 180) * 0.5
        seg = (click + noise) * amp
        end = min(n, idx + tick_len)
        y[idx:end] += seg[:end - idx]
    return write_sfx('clock_tick', y)


def sfx_whoosh():
    """Fast airy camera cut whoosh."""
    dur = 0.42
    n = int(dur * SFX_SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(3)
    noise = rng.standard_normal(n)
    # Time-varying bandpass approximation via two blended bands
    lo = signal.sosfilt(signal.butter(2, [180, 700], btype='bandpass', fs=SFX_SR, output='sos'), noise)
    mid = signal.sosfilt(signal.butter(2, [700, 2600], btype='bandpass', fs=SFX_SR, output='sos'), noise)
    hi = signal.sosfilt(signal.butter(2, [2200, 5800], btype='bandpass', fs=SFX_SR, output='sos'), noise)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    u = t / dur
    y = (lo * (1 - u) * 0.7 + mid * np.sin(np.pi * u) + hi * u * 0.45) * env
    return write_sfx('whoosh', y)


def sfx_glitch():
    """Digital time-timer glitch stutter + red spark crackle."""
    dur = 0.75
    n = int(dur * SFX_SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(4)
    y = np.zeros(n, dtype=np.float32)
    # Stutter bursts
    for st, ln, freq in [(0.0, 0.06, 880), (0.09, 0.04, 140), (0.16, 0.08, 1320), (0.29, 0.05, 220), (0.38, 0.11, 1760), (0.55, 0.09, 95)]:
        i0 = int(st * SFX_SR)
        i1 = min(n, i0 + int(ln * SFX_SR))
        tt = np.linspace(0, (i1 - i0) / SFX_SR, i1 - i0, endpoint=False)
        sq = np.sign(np.sin(2 * np.pi * freq * tt + 4 * np.sin(2 * np.pi * 65 * tt))) * 0.45
        nz = rng.standard_normal(i1 - i0) * 0.35
        y[i0:i1] += (sq + nz) * np.hanning(i1 - i0)
    y = signal.sosfilt(signal.butter(2, [200, 6200], btype='bandpass', fs=SFX_SR, output='sos'), y)
    return write_sfx('glitch', y)


def sfx_footsteps():
    """Slow echoing footsteps on wet stone alley (4 haunting steps)."""
    dur = 2.6
    n = int(dur * SFX_SR)
    y = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(5)
    for k, step_t in enumerate([0.05, 0.68, 1.32, 1.96]):
        idx = int(step_t * SFX_SR)
        sl = int(0.18 * SFX_SR)
        tt = np.linspace(0, 0.18, sl, endpoint=False)
        thump = np.sin(2 * np.pi * (95 + (k % 2) * 14) * np.exp(-tt * 14) * tt) * np.exp(-tt * 28) * 0.9
        grit = signal.sosfilt(signal.butter(2, [400, 2600], btype='bandpass', fs=SFX_SR, output='sos'), rng.standard_normal(sl)) * np.exp(-tt * 38) * 0.55
        step = thump + grit
        # Wet stone alley echo taps
        for d_s, gain in [(0.0, 1.0), (0.14, 0.34), (0.31, 0.16), (0.50, 0.08)]:
            ii = idx + int(d_s * SFX_SR)
            if ii >= n:
                break
            ee = min(n, ii + sl)
            y[ii:ee] += step[:ee - ii] * gain
    return write_sfx('footsteps', y)


def sfx_sting():
    """Ominous horror brass/sub sting on silhouette reveal."""
    dur = 2.8
    n = int(dur * SFX_SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(6)
    att = np.clip(t / 0.06, 0, 1)
    dec = np.exp(-t * 1.15)
    # Dissonant minor-2nd + tritone dark horn chord
    freqs = [55.0, 58.27, 110.0, 155.56, 233.08]
    chord = sum(np.sin(2 * np.pi * f * t + 0.4 * np.sin(2 * np.pi * 1.2 * t)) for f in freqs) / len(freqs)
    # Sawtooth grit filtered low
    saw = signal.sawtooth(2 * np.pi * 55 * t) * 0.4 + signal.sawtooth(2 * np.pi * 58.27 * t) * 0.35
    saw = signal.sosfilt(signal.butter(3, 520, btype='lowpass', fs=SFX_SR, output='sos'), saw)
    # High metallic eerie screech
    screech = np.sin(2 * np.pi * 1174 * t) * np.exp(-t * 1.6) * 0.07
    sub = np.sin(2 * np.pi * 41.2 * t) * 0.65
    y = np.tanh((chord * 0.7 + saw * 0.55 + sub + screech) * att * dec * 1.6)
    return write_sfx('sting', y)


def sfx_ambient_bed(duration: float, lines):
    """Soft evolving dark synth tension bed matched to the 3-act arc (subtle, under voice)."""
    n = int(duration * SFX_SR)
    t = np.linspace(0, duration, n, endpoint=False)

    # Act timestamps from lines
    t_act1 = lines[5]['s']
    t_act2 = lines[10]['s']
    t_act3 = lines[16]['s']
    t_end_hook = lines[23]['s']

    # Base D minor evolving pad (D2, A2, F3) with slow shimmer
    def pad_note(freq, lfo_hz, phase=0.0):
        det = freq * 1.0035
        s1 = np.sin(2 * np.pi * freq * t + phase)
        s2 = np.sin(2 * np.pi * det * t + phase * 1.3)
        mod = 0.75 + 0.25 * np.sin(2 * np.pi * lfo_hz * t)
        return (s1 + s2) * 0.5 * mod

    # Act 1: curious pulsing minor-9 synth (slightly lighter)
    pad_dark = pad_note(73.42, 0.17) * 0.42 + pad_note(110.0, 0.23, 1.0) * 0.28 + pad_note(130.81, 0.11, 2.0) * 0.18
    # Act 2/3 tension layer: dissonant Eb2 + Ab2 creeping in
    tension_w = np.clip((t - t_act2) / 5.0, 0, 1)
    alley_w = np.clip((t - t_act3) / 3.0, 0, 1) * (1.0 - 0.35 * np.clip((t - t_end_hook) / 1.5, 0, 1))
    dissonance = pad_note(77.78, 0.31, 0.5) * tension_w * 0.30 + pad_note(103.83, 0.19, 2.4) * alley_w * 0.35

    # Gentle hypnotic arpeggiated pulse in Act 1 only (fades out at Act 2!)
    act1_mask = np.clip((t - t_act1 + 0.3) / 0.8, 0, 1) * (1.0 - np.clip((t - t_act2 + 0.4) / 1.2, 0, 1))
    pulse = np.zeros(n, dtype=np.float32)
    beat = 0.25  # 16th-ish momentum
    arp_notes = [293.66, 349.23, 440.0, 329.63, 293.66, 440.0, 523.25, 349.23]
    for k, bt in enumerate(np.arange(0, duration - 0.25, beat)):
        i0 = int(bt * SFX_SR)
        ln = int(0.22 * SFX_SR)
        i1 = min(n, i0 + ln)
        tt = np.linspace(0, (i1 - i0) / SFX_SR, i1 - i0, endpoint=False)
        f = arp_notes[k % len(arp_notes)]
        pulse[i0:i1] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 14) * 0.18

    # Soft heartbeat sub in Act 2/3
    hb = np.zeros(n, dtype=np.float32)
    for bt in np.arange(t_act2, duration - 0.5, 0.95):
        for off, amp in [(0.0, 0.45), (0.24, 0.26)]:
            i0 = int((bt + off) * SFX_SR)
            ln = int(0.18 * SFX_SR)
            i1 = min(n, i0 + ln)
            if i1 <= i0:
                continue
            tt = np.linspace(0, (i1 - i0) / SFX_SR, i1 - i0, endpoint=False)
            hb[i0:i1] += np.sin(2 * np.pi * 54 * np.exp(-tt * 8) * tt) * np.exp(-tt * 20) * amp

    raw = (pad_dark + dissonance) * 0.52 + pulse * act1_mask * 0.65 + hb * (0.4 + 0.5 * alley_w)
    raw = signal.sosfilt(signal.butter(2, 1100, btype='lowpass', fs=SFX_SR, output='sos'), raw)
    # Smooth fade in/out
    fi = min(n, int(0.25 * SFX_SR))
    fo = min(n, int(0.8 * SFX_SR))
    raw[:fi] *= np.linspace(0, 1, fi)
    raw[-fo:] *= np.linspace(1, 0, fo)
    mx = np.max(np.abs(raw)) + 1e-6
    y = raw / mx * 0.78
    wav_p = FILM_PUB / 'bed.wav'
    sf.write(wav_p, y.astype(np.float32), SFX_SR)
    mp3_p = FILM_PUB / 'music.mp3'
    subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', str(wav_p), '-b:a', '192k', str(mp3_p)], check=True, capture_output=True)
    wav_p.unlink(missing_ok=True)
    print(f"Ambient bed saved: {mp3_p}")


def build_sound_json(dur: float, lines):
    events = [
        # Cold open bass drop right at Noon / Rain freezes
        ["freeze_drop.wav", lines[1]['s'], 0.08, -3.5, None, 0.3],
        # Subtle clock tick loop through Cold Open + Act 1 + Act 2 (quiet under voice)
        ["clock_tick.wav", 0.1, 0.0, -18.5, [0.0, round(lines[16]['s'], 2)], 1.2],
        # Fast camera cut whooshes
        ["whoosh.wav", lines[3]['s'], 0.18, -11.5, None, 0.1],
        ["whoosh.wav", lines[5]['s'], 0.18, -11.0, None, 0.1],
        ["whoosh.wav", lines[6]['s'], 0.18, -11.5, None, 0.1],
        ["whoosh.wav", lines[7]['s'], 0.18, -11.5, None, 0.1],
        ["whoosh.wav", lines[8]['s'], 0.18, -11.0, None, 0.1],
        ["whoosh.wav", lines[10]['s'], 0.18, -10.5, None, 0.1],
        ["whoosh.wav", lines[16]['s'], 0.18, -10.5, None, 0.1],
        ["whoosh.wav", lines[23]['s'], 0.18, -10.5, None, 0.1],
        # Glitch on Day 40 timer malfunction
        ["glitch.wav", lines[15]['s'] + 0.55, 0.05, -6.5, None, 0.15],
        # Slow echoing footsteps in dark alley
        ["footsteps.wav", lines[19]['s'] + 0.05, 0.05, -3.0, None, 0.35],
        # Ominous sting when dark silhouette steps out
        ["sting.wav", lines[20]['s'] + 0.15, 0.08, -4.5, None, 0.5],
        # Second quieter bass thump on 00:42:10 reveal
        ["freeze_drop.wav", lines[21]['s'] + 0.75, 0.08, -8.5, [0.0, 1.4], 0.4],
    ]
    sound = {
        "end": round(dur, 2),
        "music": "music.mp3",
        "music_start": 0.0,
        "bed_under": 16.5,
        "voice_eq": "equalizer=f=180:t=q:w=1.2:g=1.5,equalizer=f=3200:t=q:w=1.4:g=2.0",
        "lufs": -14.0,
        "ceiling_db": -1.0,
        "events": events,
    }
    (FILM_SRC / 'sound.json').write_text(json.dumps(sound, indent=2), encoding='utf-8')
    print(f"sound.json written ({len(events)} SFX events, end={dur:.2f}s)")


def main():
    total_dur, lines = generate_voice()
    print("Synthesizing procedural SFX & ambient tension bed...")
    sfx_freeze_drop()
    sfx_clock_tick_loop(total_dur)
    sfx_whoosh()
    sfx_glitch()
    sfx_footsteps()
    sfx_sting()
    sfx_ambient_bed(total_dur + 1.0, lines)
    build_sound_json(total_dur, lines)
    print("ALL AUDIO COMPLETE!")


if __name__ == '__main__':
    main()
