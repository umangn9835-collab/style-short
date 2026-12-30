#!/usr/bin/env python3
"""Generate narration (Kokoro ONNX), word-for-word synced caption timings,
clean procedural SFX, atmospheric bed (muted during the 0.65s alley silence beat),
and a two-pass loudnorm mastered mix (-14 LUFS, -1.0 dBTP, LRA=11, linear=true)
for the pure-2D Frozen2D Remotion composition.

Voices:
  - am_michael @ 1.08x (crisp energetic narrator)
  - bm_lewis @ 0.90x (subtle dark EQ + 15% slap-echo, NO muddy heavy reverb)
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal
from kokoro_onnx import Kokoro

KIT = Path(__file__).resolve().parents[1]
FILM_SRC = KIT / 'src/films/frozen2d'
FILM_PUB = KIT / 'public/frozen2d'
SFX_DIR = FILM_PUB / 'sfx'
FILM_SRC.mkdir(parents=True, exist_ok=True)
SFX_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = '/home/antigravity/.kokoro/kokoro-v1.0.onnx'
VOICES_PATH = '/home/antigravity/.kokoro/voices-v1.0.bin'
SR = 24000       # Kokoro native sample rate
OUT_SR = 48000   # Broadcast 48kHz stereo final mix

# Each line:
#   id: stable key for timing lookup in TSX
#   tts: exact spoken text fed to Kokoro
#   caption: list of (display_word, spoken_weight_hint) matching tts 100% word-for-word
#   voice: kokoro voice
#   speed: speech speed
#   pause_after: silence in seconds after trimmed clip
#   is_whisper: apply subtle dark EQ + 15% slap echo for silhouette antagonist
SCRIPT_LINES = [
    # Cold Open (bg_street.png)
    {
        "id": "co_1", "act": "cold_open",
        "tts": "Twelve P M.",
        "caption": [("12:00", "twelve"), ("PM.", "pee em")],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "co_2", "act": "cold_open",
        "tts": "The rain freezes mid-air.",
        "caption": [("The", "the"), ("rain", "rain"), ("FREEZES", "freezes"), ("mid-air.", "mid air")],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "co_3", "act": "cold_open",
        "tts": "Your coffee stops inches from the ground.",
        "caption": [
            ("Your", "your"), ("coffee", "coffee"), ("stops", "stops"),
            ("inches", "inches"), ("from", "from"), ("the", "the"), ("ground.", "ground"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "co_4", "act": "cold_open",
        "tts": "Above your wrist, red numbers lock: fifty-nine fifty-nine.",
        "caption": [
            ("Above", "above"), ("your", "your"), ("wrist,", "wrist"),
            ("red", "red"), ("numbers", "numbers"), ("lock:", "lock"),
            ("59:59.", "fifty nine fifty nine"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "co_5", "act": "cold_open",
        "tts": "One frozen hour. Only for you.",
        "caption": [
            ("One", "one"), ("frozen", "frozen"), ("hour.", "hour"),
            ("Only", "only"), ("for", "for"), ("YOU.", "you"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.14, "is_whisper": False,
    },

    # Act 1 — Fun / Wish (classroom, restaurant, rooftop)
    {
        "id": "a1_1", "act": "act1",
        "tts": "Day one, you slip past frozen crowds.",
        "caption": [
            ("Day", "day"), ("one,", "one"), ("you", "you"),
            ("slip", "slip"), ("past", "past"), ("frozen", "frozen"), ("crowds.", "crowds"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a1_2", "act": "act1",
        "tts": "Day four, you swipe answers right off the teacher's desk.",
        "caption": [
            ("Day", "day"), ("four,", "four"), ("you", "you"),
            ("swipe", "swipe"), ("answers", "answers"), ("right", "right"),
            ("off", "off"), ("the", "the"), ("teacher's", "teachers"), ("desk.", "desk"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a1_3", "act": "act1",
        "tts": "Day seven, five-star steak and wine, for free.",
        "caption": [
            ("Day", "day"), ("seven,", "seven"), ("five-star", "five star"),
            ("steak", "steak"), ("and", "and"), ("wine,", "wine"),
            ("for", "for"), ("free.", "free"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a1_4", "act": "act1",
        "tts": "Day ten, a penthouse rooftop over the city.",
        "caption": [
            ("Day", "day"), ("ten,", "ten"), ("a", "a"),
            ("penthouse", "penthouse"), ("rooftop", "rooftop"),
            ("over", "over"), ("the", "the"), ("city.", "city"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a1_5", "act": "act1",
        "tts": "No rules. No witnesses. Untouchable.",
        "caption": [
            ("No", "no"), ("rules.", "rules"),
            ("No", "no"), ("witnesses.", "witnesses"),
            ("UNTOUCHABLE.", "untouchable"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.16, "is_whisper": False,
    },

    # Act 2 — Escalation / Horror (bg_bathroom.png)
    {
        "id": "a2_1", "act": "act2",
        "tts": "Then Day forty hits.",
        "caption": [("Then", "then"), ("Day", "day"), ("40", "forty"), ("hits.", "hits")],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a2_2", "act": "act2",
        "tts": "You look in the mirror, and freeze.",
        "caption": [
            ("You", "you"), ("look", "look"), ("in", "in"),
            ("the", "the"), ("mirror,", "mirror"), ("and", "and"), ("freeze.", "freeze"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.12, "is_whisper": False,
    },
    {
        "id": "a2_3", "act": "act2",
        "tts": "Grey hair?",
        "caption": [("GREY", "grey"), ("HAIR?", "hair")],
        "voice": "am_michael", "speed": 1.04, "pause_after": 0.12, "is_whisper": False,
    },
    {
        "id": "a2_4", "act": "act2",
        "tts": "Every frozen hour still ages you.",
        "caption": [
            ("Every", "every"), ("frozen", "frozen"), ("hour", "hour"),
            ("still", "still"), ("ages", "ages"), ("you.", "you"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a2_5", "act": "act2",
        "tts": "Worse, your red timer is glitching.",
        "caption": [
            ("Worse,", "worse"), ("your", "your"), ("red", "red"),
            ("timer", "timer"), ("is", "is"), ("GLITCHING.", "glitching"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.18, "is_whisper": False,
    },

    # Act 3 — Dark Twist (bg_alley.png)
    {
        "id": "a3_1", "act": "act3",
        "tts": "Day forty-one. Twelve oh four P M.",
        "caption": [("Day", "day"), ("41.", "forty one"), ("12:04", "twelve oh four"), ("PM.", "pee em")],
        "voice": "am_michael", "speed": 1.06, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a3_2", "act": "act3",
        "tts": "The alley is dead still.",
        "caption": [("The", "the"), ("alley", "alley"), ("is", "is"), ("dead", "dead"), ("still.", "still")],
        # Deliberate 0.65s dramatic silence beat right before footsteps ripple!
        "voice": "am_michael", "speed": 1.06, "pause_after": 0.65, "is_whisper": False,
    },
    {
        "id": "a3_3", "act": "act3",
        "tts": "Step. Step. A puddle ripples.",
        "caption": [("Step.", "step"), ("Step.", "step"), ("A", "a"), ("puddle", "puddle"), ("ripples.", "ripples")],
        "voice": "am_michael", "speed": 1.04, "pause_after": 0.12, "is_whisper": False,
    },
    {
        "id": "a3_4", "act": "act3",
        "tts": "A dark figure steps from the mist.",
        "caption": [
            ("A", "a"), ("dark", "dark"), ("figure", "figure"),
            ("steps", "steps"), ("from", "from"), ("the", "the"), ("mist.", "mist"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.10, "is_whisper": False,
    },
    {
        "id": "a3_5", "act": "act3",
        "tts": "On his wrist glows zero forty-two ten.",
        "caption": [
            ("On", "on"), ("his", "his"), ("wrist", "wrist"),
            ("glows", "glows"), ("00:42:10.", "zero forty two ten"),
        ],
        "voice": "am_michael", "speed": 1.06, "pause_after": 0.18, "is_whisper": False,
    },
    {
        "id": "a3_6", "act": "act3",
        "tts": "Took you forty days to notice me.",
        "caption": [
            ("Took", "took"), ("you", "you"), ("forty", "forty"),
            ("days", "days"), ("to", "to"), ("notice", "notice"), ("me.", "me"),
        ],
        "voice": "bm_lewis", "speed": 0.90, "pause_after": 0.28, "is_whisper": True,
    },

    # Outro Comment Bait (bg_street.png)
    {
        "id": "out_1", "act": "outro",
        "tts": "Day one with one frozen hour, what's the first thing you do? Be honest.",
        "caption": [
            ("Day", "day"), ("one", "one"), ("with", "with"), ("one", "one"),
            ("frozen", "frozen"), ("hour,", "hour"),
            ("what's", "whats"), ("the", "the"), ("first", "first"),
            ("thing", "thing"), ("YOU", "you"), ("do?", "do"),
            ("Be", "be"), ("honest.", "honest"),
        ],
        "voice": "am_michael", "speed": 1.08, "pause_after": 0.55, "is_whisper": False,
    },
]


def trim_silence(y: np.ndarray, thr=0.011, pad_s=0.018) -> np.ndarray:
    """Trim leading and trailing silence cleanly with tiny safety fade pads."""
    pad = int(pad_s * SR)
    idx = np.where(np.abs(y) > thr)[0]
    if len(idx) == 0:
        return y
    i0 = max(0, int(idx[0]) - pad)
    i1 = min(len(y), int(idx[-1]) + pad)
    out = y[i0:i1].copy()
    fade = min(int(0.008 * SR), len(out) // 4)
    if fade > 0:
        out[:fade] *= np.linspace(0, 1, fade)
        out[-fade:] *= np.linspace(1, 0, fade)
    return out


def antagonist_voice_fx(y: np.ndarray, sr: int) -> np.ndarray:
    """Clean subtle dark EQ + light 15% slap-echo (NO muddy heavy reverb)."""
    # High-pass to keep clarity, gentle low-shelf presence, subtle dark roll-off
    sos_hp = signal.butter(2, 110, btype='highpass', fs=sr, output='sos')
    sos_lp = signal.butter(2, 5200, btype='lowpass', fs=sr, output='sos')
    out = signal.sosfilt(sos_lp, signal.sosfilt(sos_hp, y)).astype(np.float32)

    # Subtle chest warmth around 170 Hz
    b_warm, a_warm = signal.iirpeak(170.0 / (sr / 2), Q=1.4)
    out = out + signal.lfilter(b_warm, a_warm, out) * 0.22

    # Crisp light 15% slap-echo (105ms) — intelligible, ominous, never muddy
    d1 = int(0.105 * sr)
    buf = np.zeros(len(out) + d1 + int(0.04 * sr), dtype=np.float32)
    buf[:len(out)] += out
    buf[d1:d1 + len(out)] += out * 0.15
    mx = np.max(np.abs(buf)) + 1e-6
    return (buf / mx * 0.88).astype(np.float32)


def syllable_weight(hint: str, disp: str) -> float:
    clean = re.sub(r'[^a-zA-Z\s]', '', hint).strip()
    words = clean.split()
    w = 0.0
    for wd in words:
        vowels = len(re.findall(r'[aeiouy]+', wd.lower()))
        w += max(1.0, vowels * 0.85 + len(wd) * 0.28)
    # Pause weight for punctuation on display token
    if disp.endswith(('.', '!', '?')):
        w += 0.95
    elif disp.endswith((',', ':')):
        w += 0.45
    return max(0.8, w)


def resample_to_out(y: np.ndarray, in_sr: int, out_sr: int) -> np.ndarray:
    if in_sr == out_sr:
        return y.astype(np.float32)
    # Clean polyphase resampling
    g = np.gcd(in_sr, out_sr)
    return signal.resample_poly(y, out_sr // g, in_sr // g).astype(np.float32)


def generate_voice():
    print("Loading Kokoro ONNX...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    chunks = []
    words_out = []
    lines_out = []
    speech_env_samples = []  # track per-frame (30fps) mouth amplitude directly from voice

    t = 0.06  # crisp 60ms start lead-in
    chunks.append(np.zeros(int(round(t * SR)), dtype=np.float32))

    for i, entry in enumerate(SCRIPT_LINES):
        samples, sr = kokoro.create(entry["tts"], voice=entry["voice"], speed=entry["speed"], lang="en-us")
        assert sr == SR
        samples = trim_silence(samples.astype(np.float32))

        if entry["is_whisper"]:
            samples = antagonist_voice_fx(samples, SR)
            rms = np.sqrt(np.mean(samples ** 2)) + 1e-6
            samples = samples * (0.165 / rms)
        else:
            rms = np.sqrt(np.mean(samples ** 2)) + 1e-6
            samples = samples * (0.185 / rms)

        samples = np.tanh(samples * 1.15) / 1.08
        dur = len(samples) / SR
        ls = t
        le = t + dur

        # Assign exact spoken-weight word timings inside [ls, le]
        # Measure active energy bounds to avoid stretching tail echo on whisper
        energy = np.abs(samples)
        win = max(1, int(0.015 * SR))
        smooth = np.convolve(energy, np.ones(win) / win, mode="same")
        active = np.where(smooth > smooth.max() * 0.06)[0]
        speech_s = ls + (active[0] / SR if len(active) else 0.0)
        speech_e = ls + (active[-1] / SR if len(active) else dur)
        speech_dur = max(0.1, speech_e - speech_s)

        cap_pairs = entry["caption"]
        wts = [syllable_weight(hint, disp) for disp, hint in cap_pairs]
        tot_wt = sum(wts)
        acc = 0.0
        line_words = []
        for (disp, _hint), wt in zip(cap_pairs, wts):
            ws = speech_s + (acc / tot_wt) * speech_dur
            acc += wt
            we = speech_s + (acc / tot_wt) * speech_dur
            wobj = {
                "w": disp,
                "s": round(ws, 3),
                "e": round(we, 3),
                "line": entry["id"],
                "act": entry["act"],
                "whisper": entry["is_whisper"],
            }
            words_out.append(wobj)
            line_words.append(wobj)

        lines_out.append({
            "i": i,
            "id": entry["id"],
            "act": entry["act"],
            "tts": entry["tts"],
            "text": " ".join(d for d, _ in cap_pairs),
            "s": round(ls, 3),
            "e": round(le, 3),
            "pauseAfter": entry["pause_after"],
            "voice": entry["voice"],
            "whisper": entry["is_whisper"],
        })

        chunks.append(samples)
        t += dur
        if entry["pause_after"] > 0:
            chunks.append(np.zeros(int(round(entry["pause_after"] * SR)), dtype=np.float32))
            t += entry["pause_after"]

        print(f"  [{i:02d}] {entry['id']:6s} {ls:5.2f}s - {le:5.2f}s (gap {entry['pause_after']:.2f}s) [{entry['voice']}]: {entry['tts']}")

    voice_24k = np.concatenate(chunks)
    total_dur = len(voice_24k) / SR

    # Compute smooth 30fps syllable/amplitude envelope for mouth animation (0..1)
    fps = 30
    n_frames = int(np.ceil(total_dur * fps))
    env = []
    for f in range(n_frames):
        i0 = int(round((f / fps) * SR))
        i1 = min(len(voice_24k), int(round(((f + 1) / fps) * SR)))
        if i1 <= i0:
            env.append(0.0)
        else:
            r = float(np.sqrt(np.mean(voice_24k[i0:i1] ** 2)))
            env.append(round(min(1.0, max(0.0, (r - 0.02) / 0.22)), 3))

    # Write clean voice WAV (high-pass + gentle broadcast compression)
    tmp_v = FILM_PUB / '_voice_raw.wav'
    sf.write(tmp_v, voice_24k, SR)
    voice_48k_path = FILM_PUB / 'voice.wav'
    subprocess.run([
        'ffmpeg', '-hide_banner', '-y', '-i', str(tmp_v),
        '-ac', '1', '-ar', str(OUT_SR),
        '-af', 'highpass=f=75,equalizer=f=185:t=q:w=1.2:g=1.4,equalizer=f=3200:t=q:w=1.4:g=2.0,acompressor=threshold=-18dB:ratio=2.6:attack=6:release=65:makeup=1.8dB',
        str(voice_48k_path),
    ], check=True, capture_output=True)
    tmp_v.unlink(missing_ok=True)

    voice_48k, _ = sf.read(voice_48k_path, dtype='float32')
    return total_dur, voice_48k, lines_out, words_out, env


# ------------------------------------------------------------------ Clean Pro SFX
def synth_freeze_drop(sr=OUT_SR) -> np.ndarray:
    """Deep sub-bass time-freeze drop + crisp glass halt."""
    dur = 2.0
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(11)
    freq = 128.0 * np.exp(-t * 2.5) + 31.0
    phase = 2 * np.pi * np.cumsum(freq) / sr
    sub = np.sin(phase) * np.exp(-t * 1.45) * 0.95
    snap = signal.sosfilt(signal.butter(2, [1300, 6200], btype='bandpass', fs=sr, output='sos'), rng.standard_normal(n))
    snap *= np.exp(-t * 28.0) * 0.45
    shimmer = (np.sin(2 * np.pi * 660 * t) + 0.5 * np.sin(2 * np.pi * 990 * t)) * np.exp(-t * 4.2) * 0.08
    out = np.tanh((sub + snap + shimmer) * 1.25)
    return out.astype(np.float32)


def synth_clock_ticks(duration: float, mute_window: tuple, sr=OUT_SR) -> np.ndarray:
    """Subtle atmospheric mechanical clock tick (1 tick every 0.5s), muted during silence beat."""
    n = int(round(duration * sr))
    y = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(12)
    tlen = int(0.036 * sr)
    tt = np.linspace(0, 0.036, tlen, endpoint=False)
    ms, me = mute_window
    for k, pos in enumerate(np.arange(0.35, duration - 0.15, 0.5)):
        if ms <= pos <= me:
            continue
        idx = int(round(pos * sr))
        pitch = 2250 if k % 2 == 0 else 1780
        amp = 0.52 if k % 2 == 0 else 0.34
        click = (np.sin(2 * np.pi * pitch * tt) * 0.6 + np.sin(2 * np.pi * 780 * tt) * 0.4) * np.exp(-tt * 155)
        nz = signal.sosfilt(signal.butter(2, [1800, 6800], btype='bandpass', fs=sr, output='sos'), rng.standard_normal(tlen)) * np.exp(-tt * 200) * 0.35
        seg = (click + nz) * amp
        end = min(n, idx + tlen)
        y[idx:end] += seg[:end - idx]
    return y


def synth_soft_whoosh(sr=OUT_SR) -> np.ndarray:
    """Soft low-volume airy whoosh ONLY for the 4 major act transitions."""
    dur = 0.48
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(13)
    nz = rng.standard_normal(n)
    lo = signal.sosfilt(signal.butter(2, [140, 520], btype='bandpass', fs=sr, output='sos'), nz)
    mid = signal.sosfilt(signal.butter(2, [520, 1800], btype='bandpass', fs=sr, output='sos'), nz)
    u = t / dur
    env = np.sin(np.pi * u) ** 1.8
    return ((lo * (1 - u) * 0.8 + mid * u * 0.55) * env).astype(np.float32)


def synth_glitch_crackle(sr=OUT_SR) -> np.ndarray:
    """Crisp short digital glitch crackle for the Day 40 timer glitch."""
    dur = 0.58
    n = int(dur * sr)
    rng = np.random.default_rng(14)
    y = np.zeros(n, dtype=np.float32)
    for st, ln, freq in [(0.00, 0.045, 920), (0.07, 0.03, 180), (0.14, 0.06, 1520), (0.25, 0.04, 260), (0.35, 0.07, 1940), (0.47, 0.05, 110)]:
        i0 = int(st * sr)
        i1 = min(n, i0 + int(ln * sr))
        tt = np.linspace(0, (i1 - i0) / sr, i1 - i0, endpoint=False)
        sq = np.sign(np.sin(2 * np.pi * freq * tt + 3.0 * np.sin(2 * np.pi * 55 * tt))) * 0.42
        nz = rng.standard_normal(i1 - i0) * 0.35
        y[i0:i1] += (sq + nz) * np.hanning(i1 - i0)
    y = signal.sosfilt(signal.butter(2, [280, 5600], btype='bandpass', fs=sr, output='sos'), y)
    mx = np.max(np.abs(y)) + 1e-6
    return (y / mx * 0.85).astype(np.float32)


def synth_wet_footsteps(sr=OUT_SR) -> np.ndarray:
    """Clean echoing footsteps on wet alley pavement (3 crisp steps)."""
    dur = 2.4
    n = int(dur * sr)
    y = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(15)
    for k, st in enumerate([0.0, 0.62, 1.24]):
        idx = int(round(st * sr))
        sl = int(0.16 * sr)
        tt = np.linspace(0, 0.16, sl, endpoint=False)
        # Heel thump + wet splash grit
        thump = np.sin(2 * np.pi * (88 + (k % 2) * 14) * np.exp(-tt * 15) * tt) * np.exp(-tt * 30) * 0.88
        splash = signal.sosfilt(signal.butter(2, [650, 3800], btype='bandpass', fs=sr, output='sos'), rng.standard_normal(sl)) * np.exp(-tt * 28) * 0.52
        step = thump + splash
        # Alley reflection taps
        for delay_s, g in [(0.0, 1.0), (0.13, 0.30), (0.28, 0.13), (0.45, 0.06)]:
            ii = idx + int(delay_s * sr)
            if ii >= n:
                break
            ee = min(n, ii + sl)
            y[ii:ee] += step[:ee - ii] * g
    mx = np.max(np.abs(y)) + 1e-6
    return (y / mx * 0.88).astype(np.float32)


def synth_twist_sub_hit(sr=OUT_SR) -> np.ndarray:
    """Deep cinematic sub-hit + eerie muted low brass on final twist line."""
    dur = 2.6
    n = int(dur * sr)
    t = np.linspace(0, dur, n, endpoint=False)
    att = np.clip(t / 0.04, 0, 1)
    dec = np.exp(-t * 1.15)
    sub = np.sin(2 * np.pi * (46.0 * np.exp(-t * 0.25) + 28.0) * t) * 0.85
    chord = (
        np.sin(2 * np.pi * 55.0 * t) * 0.45
        + np.sin(2 * np.pi * 58.27 * t) * 0.35
        + np.sin(2 * np.pi * 110.0 * t) * 0.22
        + np.sin(2 * np.pi * 155.56 * t) * 0.14
    )
    out = np.tanh((sub + chord * 0.65) * att * dec * 1.35)
    out = signal.sosfilt(signal.butter(2, 480, btype='lowpass', fs=sr, output='sos'), out)
    return out.astype(np.float32)


def synth_tension_bed(duration: float, lines: list, mute_window: tuple, sr=OUT_SR) -> np.ndarray:
    """Low dark synth tension bed (ducked -15dB under voice, COMPLETELY muted during 0.65s alley silence beat)."""
    n = int(round(duration * sr))
    t = np.linspace(0, duration, n, endpoint=False)

    by_id = {l['id']: l for l in lines}
    t_a1 = by_id['a1_1']['s']
    t_a2 = by_id['a2_1']['s']
    t_a3 = by_id['a3_1']['s']
    t_out = by_id['out_1']['s']

    def pad(freq, lfo, ph=0.0):
        s1 = np.sin(2 * np.pi * freq * t + ph)
        s2 = np.sin(2 * np.pi * (freq * 1.003) * t + ph * 1.2)
        return (s1 + s2) * 0.5 * (0.78 + 0.22 * np.sin(2 * np.pi * lfo * t))

    # D minor dark drone
    base = pad(73.42, 0.14) * 0.48 + pad(110.0, 0.21, 0.9) * 0.26 + pad(130.81, 0.11, 1.8) * 0.16
    w_a2 = np.clip((t - t_a2) / 4.0, 0, 1)
    w_a3 = np.clip((t - t_a3) / 2.5, 0, 1) * (1.0 - 0.3 * np.clip((t - t_out) / 1.2, 0, 1))
    dissonance = pad(77.78, 0.27, 0.4) * w_a2 * 0.28 + pad(103.83, 0.18, 2.2) * w_a3 * 0.30

    # Gentle rhythmic pulse in Act 1 only
    a1_mask = np.clip((t - t_a1 + 0.25) / 0.6, 0, 1) * (1.0 - np.clip((t - t_a2 + 0.35) / 0.9, 0, 1))
    pulse = np.zeros(n, dtype=np.float32)
    notes = [293.66, 349.23, 440.0, 329.63]
    for k, bt in enumerate(np.arange(t_a1, t_a2 + 0.5, 0.25)):
        i0 = int(round(bt * sr))
        ln = int(0.18 * sr)
        i1 = min(n, i0 + ln)
        if i1 <= i0:
            continue
        tt = np.linspace(0, (i1 - i0) / sr, i1 - i0, endpoint=False)
        pulse[i0:i1] += np.sin(2 * np.pi * notes[k % len(notes)] * tt) * np.exp(-tt * 16.0) * 0.14

    raw = (base + dissonance) * 0.55 + pulse * a1_mask * 0.55
    raw = signal.sosfilt(signal.butter(2, 920, btype='lowpass', fs=sr, output='sos'), raw)

    # Smooth fade in/out
    fi = min(n, int(0.18 * sr))
    fo = min(n, int(0.75 * sr))
    raw[:fi] *= np.linspace(0, 1, fi)
    raw[-fo:] *= np.linspace(1, 0, fo)

    # HARD CLEAN MUTE across the 0.65s dramatic alley silence beat!
    ms, me = mute_window
    m0 = max(0, int(round(ms * sr)))
    m1 = min(n, int(round(me * sr)))
    xf = int(0.03 * sr)
    if m0 - xf > 0:
        raw[m0 - xf:m0] *= np.linspace(1, 0, xf)
    raw[m0:m1] = 0.0
    if m1 + xf < n:
        raw[m1:m1 + xf] *= np.linspace(0, 1, xf)

    mx = np.max(np.abs(raw)) + 1e-6
    return (raw / mx * 0.72).astype(np.float32)


def add_at(mix: np.ndarray, clip: np.ndarray, t_s: float, gain: float):
    i0 = int(round(t_s * OUT_SR))
    if i0 >= len(mix) or i0 < 0:
        return
    i1 = min(len(mix), i0 + len(clip))
    mix[i0:i1] += clip[:i1 - i0] * gain


def build_master_mix(total_dur: float, voice_48k: np.ndarray, lines: list):
    by_id = {l['id']: l for l in lines}

    # Exact 0.65s silence window: right after "The alley is dead still." -> before "Step. Step."
    sil_start = by_id['a3_2']['e']
    sil_end = by_id['a3_3']['s']
    print(f"Dramatic alley silence window: {sil_start:.3f}s -> {sil_end:.3f}s ({sil_end - sil_start:.3f}s)")

    n = int(round(total_dur * OUT_SR))
    v = np.zeros(n, dtype=np.float32)
    v[:min(n, len(voice_48k))] = voice_48k[:min(n, len(voice_48k))]

    # Duck bed -15dB (0.178x) relative to voice baseline RMS
    bed = synth_tension_bed(total_dur, lines, (sil_start, sil_end), OUT_SR)
    ticks = synth_clock_ticks(total_dur, (sil_start, sil_end), OUT_SR)
    # Cut clock ticks after alley silence so the alley feels eerily dead
    t_tick_end = int(round(sil_start * OUT_SR))
    ticks[t_tick_end:] = 0.0

    # Sidechain envelope: duck bed slightly extra under active speech (~-15dB total)
    env = np.abs(v)
    win = int(0.08 * OUT_SR)
    env_sm = signal.sosfilt(signal.butter(1, 5.0, btype='lowpass', fs=OUT_SR, output='sos'), env)
    duck = 1.0 - np.clip(env_sm * 5.0, 0.0, 0.42)  # deeper under voice

    mix = np.zeros(n, dtype=np.float32)
    mix += v * 1.0
    mix += bed * 0.17 * duck       # ~ -15dB under voice, 0.0 during silence beat
    mix += ticks * 0.075 * duck    # subtle clock tick

    # Deep sub-bass time-freeze drop at 0:00
    freeze_drop = synth_freeze_drop(OUT_SR)
    add_at(mix, freeze_drop, 0.0, 0.42)

    # Soft low-volume whoosh ONLY on the 4 major act transitions
    whoosh = synth_soft_whoosh(OUT_SR)
    for act_line_id in ['a1_1', 'a2_1', 'a3_1', 'out_1']:
        add_at(mix, whoosh, max(0.0, by_id[act_line_id]['s'] - 0.18), 0.19)

    # Crisp short digital glitch crackle on Day 40 timer glitch
    glitch = synth_glitch_crackle(OUT_SR)
    add_at(mix, glitch, by_id['a2_5']['s'] + 0.62, 0.30)

    # Clean echoing footsteps on wet pavement right as silence breaks!
    steps = synth_wet_footsteps(OUT_SR)
    add_at(mix, steps, sil_end - 0.04, 0.42)

    # Deep cinematic sub-hit on the final twist line ("Took you forty days to notice me.")
    sub_hit = synth_twist_sub_hit(OUT_SR)
    add_at(mix, sub_hit, by_id['a3_6']['s'] - 0.05, 0.46)

    # Absolute mathematical zero during the 0.65s dramatic alley silence beat (safety check)
    m0 = int(round((sil_start + 0.025) * OUT_SR))
    m1 = int(round((sil_end - 0.045) * OUT_SR))
    if m1 > m0:
        mix[m0:m1] = 0.0

    # Save pre-loudnorm stereo WAV
    raw_mix_p = FILM_PUB / 'mix_raw.wav'
    stereo = np.stack([mix, mix], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-6
    if peak > 0.96:
        stereo = stereo / peak * 0.96
    sf.write(raw_mix_p, stereo, OUT_SR)

    # Two-pass FFmpeg loudnorm (I=-14, TP=-1.0, LRA=11, linear=true)
    print("Running two-pass FFmpeg loudnorm (I=-14, TP=-1.0, LRA=11, linear=true)...")
    p1 = subprocess.run([
        'ffmpeg', '-hide_banner', '-i', str(raw_mix_p),
        '-af', 'loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json',
        '-f', 'null', '-'
    ], capture_output=True, text=True, check=True)
    m = re.search(r'\{[^{}]*"input_i"[^{}]*\}', p1.stderr, re.S)
    if not m:
        raise RuntimeError(f"Could not parse loudnorm pass-1 JSON:\n{p1.stderr}")
    stats = json.loads(m.group(0))
    print(f"  Pass 1 measured: I={stats['input_i']} LUFS, TP={stats['input_tp']} dBTP, LRA={stats['input_lra']} LU")

    af2 = (
        f"loudnorm=I=-14:TP=-1.0:LRA=11:linear=true"
        f":measured_I={stats['input_i']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
    )
    master_wav = FILM_PUB / 'master.wav'
    subprocess.run([
        'ffmpeg', '-hide_banner', '-y', '-i', str(raw_mix_p),
        '-af', af2, '-ar', str(OUT_SR), '-ac', '2', '-c:a', 'pcm_s16le',
        str(master_wav),
    ], check=True, capture_output=True)
    raw_mix_p.unlink(missing_ok=True)
    print(f"Mastered audio saved: {master_wav} ({total_dur:.2f}s)")

    return {
        "duration": round(total_dur, 3),
        "silenceStart": round(sil_start, 3),
        "silenceEnd": round(sil_end, 3),
        "lufs": -14.0,
        "tp": -1.0,
        "lra": 11.0,
    }


def main():
    total_dur, voice_48k, lines_out, words_out, env = generate_voice()
    meta = build_master_mix(total_dur, voice_48k, lines_out)

    timing = {
        **meta,
        "fps": 30,
        "frames": int(np.ceil(total_dur * 30)),
        "lines": lines_out,
        "words": words_out,
        "mouthEnv": env,
    }
    timing_path = FILM_SRC / 'timing.json'
    timing_path.write_text(json.dumps(timing, indent=2), encoding='utf-8')
    print(f"Timing manifest saved: {timing_path} ({timing['frames']} frames @ 30fps, {len(words_out)} caption words)")


if __name__ == '__main__':
    main()
