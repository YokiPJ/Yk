import os
import math
import subprocess
import numpy as np
from scipy import signal

SR = 32000
OUT_DIR = os.path.join("assets", "music")
TMP_DIR = os.path.join(".tmp_ost_wav")


def ensure_dirs():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def butter(x, btype, cutoff, order=3, sr=SR):
    nyq = sr * 0.5
    if isinstance(cutoff, (tuple, list)):
        wn = [max(18.0, min(nyq * 0.94, c)) / nyq for c in cutoff]
    else:
        wn = max(18.0, min(nyq * 0.94, cutoff)) / nyq
    sos = signal.butter(order, wn, btype=btype, output="sos")
    return signal.sosfilt(sos, x)


class LoopComposer:
    """Seamless stereo loop composer with wrap-around mixing (tails wrap back to t=0!)."""
    def __init__(self, bpm, bars, seed=42):
        self.bpm = bpm
        self.beat = 60.0 / bpm
        self.dur = bars * 4.0 * self.beat
        self.n = int(round(self.dur * SR))
        self.L = np.zeros(self.n, dtype=np.float64)
        self.R = np.zeros(self.n, dtype=np.float64)
        self.rng = np.random.default_rng(seed)

    def add_wrap(self, t_s, arr, gain=1.0, pan=0.0):
        idx = int(round(t_s * SR)) % self.n
        gl = gain * math.cos((pan + 1.0) * math.pi * 0.25)
        gr = gain * math.sin((pan + 1.0) * math.pi * 0.25)
        m = len(arr)
        if m == 0:
            return
        if idx + m <= self.n:
            self.L[idx:idx + m] += arr * gl
            self.R[idx:idx + m] += arr * gr
        else:
            first = self.n - idx
            self.L[idx:] += arr[:first] * gl
            self.R[idx:] += arr[:first] * gr
            rem = m - first
            if rem <= self.n:
                self.L[:rem] += arr[first:] * gl
                self.R[:rem] += arr[first:] * gr
            else:
                pos = first
                while pos < m:
                    chunk = min(self.n, m - pos)
                    self.L[:chunk] += arr[pos:pos + chunk] * gl
                    self.R[:chunk] += arr[pos:pos + chunk] * gr
                    pos += chunk

    def harp(self, beat_pos, midi, dur_beats=2.0, amp=0.22, pan=0.0, bright=0.84):
        freq = midi_to_hz(midi)
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        period = max(4, int(round(SR / freq)))
        exc = self.rng.standard_normal(period)
        exc = butter(exc, "lowpass", min(9500.0, freq * 7.5), order=2)
        exc /= np.max(np.abs(exc)) + 1e-9
        buf = np.zeros(n, dtype=np.float64)
        buf[:period] = exc
        decay = 0.9968 - 0.0022 * (1.0 - bright)
        c1 = 0.5 + 0.34 * bright
        c2 = 1.0 - c1
        for i in range(period, n):
            buf[i] = decay * (c1 * buf[i - period] + c2 * buf[i - period + 1])
        t = np.arange(n) / SR
        att = np.minimum(1.0, t / 0.004)
        rel = np.ones(n)
        rn = min(n, int(0.08 * SR))
        rel[-rn:] = np.linspace(1.0, 0.0, rn)
        y = (buf + 0.12 * np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.35)) * att * rel
        self.add_wrap(beat_pos * self.beat, y, amp, pan)

    def flute(self, beat_pos, midi, dur_beats=1.0, amp=0.18, pan=0.1, vib_hz=5.3):
        freq = midi_to_hz(midi)
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        t = np.arange(n) / SR
        vib = 1.0 + 0.0065 * np.sin(2 * np.pi * vib_hz * t) * np.minimum(1.0, t / 0.18)
        ph = 2 * np.pi * np.cumsum(freq * vib) / SR
        tone = 0.72 * np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
        breath = butter(self.rng.standard_normal(n), "bandpass", (freq * 1.4, min(11000, freq * 4.0)), order=2) * 0.09
        att = np.minimum(1.0, t / 0.055)
        rel = np.minimum(1.0, np.maximum(0.0, (dur_s - t) / 0.075))
        self.add_wrap(beat_pos * self.beat, (tone + breath) * att * rel, amp, pan)

    def strings_chord(self, beat_pos, midis, dur_beats=4.0, amp=0.11, cutoff=2400.0):
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        t = np.arange(n) / SR
        att = np.minimum(1.0, t / min(0.32, dur_s * 0.25)) ** 1.2
        rel = np.minimum(1.0, np.maximum(0.0, (dur_s - t) / min(0.38, dur_s * 0.28)))
        env = att * rel
        for idx, m in enumerate(midis):
            f = midi_to_hz(m)
            # 3 detuned sawtooth oscillators for lush JRPG string ensemble
            y = np.zeros(n)
            for det in (-0.0042, 0.0, 0.0045):
                ph = (f * (1.0 + det) * t + self.rng.random()) % 1.0
                y += (2.0 * ph - 1.0)
            y = butter(y / 3.0, "lowpass", cutoff, order=3) * env
            pan = -0.38 + 0.76 * (idx / max(1, len(midis) - 1))
            self.add_wrap(beat_pos * self.beat, y, amp, pan)

    def celesta(self, beat_pos, midi, dur_beats=1.2, amp=0.14, pan=-0.2):
        f = midi_to_hz(midi)
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        t = np.arange(n) / SR
        y = (
            0.75 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.28)
            + 0.30 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t / 0.16)
            + 0.12 * np.sin(2 * np.pi * f * 4.01 * t) * np.exp(-t / 0.08)
        )
        y *= np.minimum(1.0, t / 0.003)
        self.add_wrap(beat_pos * self.beat, y, amp, pan)

    def lead_anime(self, beat_pos, midi, dur_beats=0.5, amp=0.17, pan=0.05, bright=3800.0):
        f = midi_to_hz(midi)
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        t = np.arange(n) / SR
        vib = 1.0 + 0.005 * np.sin(2 * np.pi * 6.0 * t) * np.minimum(1.0, t / 0.14)
        ph1 = np.cumsum(f * vib / SR) % 1.0
        ph2 = np.cumsum(f * 1.0035 * vib / SR) % 1.0
        # Bright anime violin/synth lead
        saw = (2.0 * ph1 - 1.0) * 0.6 + (2.0 * ph2 - 1.0) * 0.4
        sq = np.sign(np.sin(2 * np.pi * ph1)) * 0.22
        y = butter(saw + sq, "lowpass", bright, order=3)
        att = np.minimum(1.0, t / 0.018)
        rel = np.minimum(1.0, np.maximum(0.0, (dur_s - t) / 0.045))
        self.add_wrap(beat_pos * self.beat, y * att * rel, amp, pan)

    def bass(self, beat_pos, midi, dur_beats=0.5, amp=0.28):
        f = midi_to_hz(midi)
        dur_s = dur_beats * self.beat
        n = max(16, int(dur_s * SR))
        t = np.arange(n) / SR
        ph = (f * t) % 1.0
        saw = 2.0 * ph - 1.0
        sub = np.sin(2 * np.pi * f * t)
        y = butter(saw * 0.55 + sub * 0.65, "lowpass", 420.0, order=3)
        att = np.minimum(1.0, t / 0.008)
        rel = np.minimum(1.0, np.maximum(0.0, (dur_s - t) / 0.04))
        self.add_wrap(beat_pos * self.beat, y * att * rel, amp, 0.0)

    def taiko(self, beat_pos, amp=0.45, low=True):
        dur_s = 0.34 if low else 0.18
        n = int(dur_s * SR)
        t = np.arange(n) / SR
        f0 = 118.0 if low else 210.0
        f1 = 44.0 if low else 95.0
        freq = f0 * ((f1 / f0) ** (t / dur_s) ** 0.45)
        ph = 2 * np.pi * np.cumsum(freq) / SR
        body = np.sin(ph) * np.exp(-t / (0.12 if low else 0.06))
        slap = butter(self.rng.standard_normal(n), "bandpass", (600, 3400), order=2) * np.exp(-t / 0.015) * 0.42
        y = (body + slap) * np.minimum(1.0, t / 0.002)
        self.add_wrap(beat_pos * self.beat, y, amp, 0.0 if low else (0.2 if (beat_pos % 1) else -0.2))

    def shaker(self, beat_pos, amp=0.075, pan=0.25):
        n = int(0.055 * SR)
        t = np.arange(n) / SR
        y = butter(self.rng.standard_normal(n), "highpass", 5200.0, order=2)
        y *= np.minimum(1.0, t / 0.005) * np.exp(-t / 0.016)
        self.add_wrap(beat_pos * self.beat, y, amp, pan)

    def snare(self, beat_pos, amp=0.24):
        n = int(0.18 * SR)
        t = np.arange(n) / SR
        snap = np.sin(2 * np.pi * (195.0 * np.exp(-t * 14.0)) * t) * np.exp(-t / 0.032)
        wires = butter(self.rng.standard_normal(n), "bandpass", (1400, 7800), order=2) * np.exp(-t / 0.048)
        self.add_wrap(beat_pos * self.beat, snap * 0.6 + wires * 0.85, amp, -0.08)

    def finish(self, rev_wet=0.22, target_db=-3.2):
        # Circular stereo lush reverb so the loop seam is 100% invisible!
        ir_n = int(0.9 * SR)
        t = np.arange(ir_n) / SR
        for ch, buf in enumerate((self.L, self.R)):
            ir = self.rng.standard_normal(ir_n) * np.exp(-t / 0.24)
            ir = butter(ir, "lowpass", 3400.0, order=2)
            ir[: int(0.018 * SR)] = 0.0
            ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
            # Circular convolution via doubled signal slice
            dbl = np.concatenate([buf, buf])
            conv = signal.fftconvolve(dbl, ir, mode="full")[self.n : self.n * 2]
            if ch == 0:
                self.L = buf + conv * rev_wet
            else:
                self.R = buf + conv * rev_wet

        # Stereo glue & soft limiting
        L = butter(self.L, "highpass", 28.0, order=2)
        R = butter(self.R, "highpass", 28.0, order=2)
        L = np.tanh(L * 1.15) / math.tanh(1.15)
        R = np.tanh(R * 1.15) / math.tanh(1.15)
        peak = max(float(np.max(np.abs(L))), float(np.max(np.abs(R))), 1e-6)
        gain = (10.0 ** (target_db / 20.0)) / peak
        return np.clip(L * gain, -0.98, 0.98), np.clip(R * gain, -0.98, 0.98)


def compose_village():
    """Vilarrubra Real: Warm, cozy JRPG sunlit town theme in D Major (104 BPM, 8 bars)."""
    c = LoopComposer(bpm=104, bars=8, seed=101)
    # Progression: Dmaj7 -> Bm7 -> Gmaj7 -> A7sus4 | Dmaj7 -> F#m7 -> Gmaj7 -> A7
    chords = [
        [50, 57, 62, 66],  # D
        [47, 54, 59, 62],  # Bm
        [43, 50, 55, 59],  # G
        [45, 52, 57, 61],  # A
        [50, 57, 62, 66],  # D
        [42, 49, 54, 57],  # F#m
        [43, 50, 55, 59],  # G
        [45, 52, 57, 61],  # A
    ]
    for bar, ch in enumerate(chords):
        b0 = bar * 4.0
        c.strings_chord(b0, ch, 4.0, amp=0.075, cutoff=1750.0)
        c.bass(b0, ch[0] - 12, 3.6, amp=0.14)
        # Flowing harp arpeggio (8th notes)
        arp = [ch[0], ch[1], ch[2], ch[3], ch[2] + 12, ch[3], ch[2], ch[1]]
        for i, note in enumerate(arp):
            c.harp(b0 + i * 0.5, note, 1.8, amp=0.15 if i % 2 == 0 else 0.11, pan=-0.32 + (i % 4) * 0.18)
        # Gentle town shaker pulse
        c.shaker(b0 + 1.0, 0.032, 0.3)
        c.shaker(b0 + 3.0, 0.032, -0.3)

    # Cozy flute + celesta melody
    melody = [
        (0.0, 74, 1.5), (1.5, 76, 0.5), (2.0, 78, 1.0), (3.0, 81, 1.0),
        (4.0, 78, 1.5), (5.5, 76, 0.5), (6.0, 74, 2.0),
        (8.0, 71, 1.0), (9.0, 74, 1.0), (10.0, 76, 1.5), (11.5, 74, 0.5),
        (12.0, 73, 2.0), (14.0, 76, 1.5), (15.5, 73, 0.5),
        (16.0, 74, 1.5), (17.5, 78, 0.5), (18.0, 81, 1.5), (19.5, 83, 0.5),
        (20.0, 81, 1.5), (21.5, 78, 0.5), (22.0, 76, 2.0),
        (24.0, 79, 1.0), (25.0, 78, 1.0), (26.0, 76, 1.0), (27.0, 74, 1.0),
        (28.0, 76, 2.0), (30.0, 73, 1.5), (31.5, 76, 0.5),
    ]
    for b, m, d in melody:
        c.flute(b, m, d * 0.96, amp=0.145, pan=0.15)
        if b % 2.0 == 0:
            c.celesta(b, m + 12 if m < 79 else m, 1.4, amp=0.075, pan=-0.28)
    return c.finish(rev_wet=0.28, target_db=-4.0)


def compose_explore():
    """Open Continent: Adventurous anime fantasy overworld theme in B Minor / D Major (118 BPM, 8 bars)."""
    c = LoopComposer(bpm=118, bars=8, seed=202)
    chords = [
        [47, 54, 59, 62],  # Bm
        [43, 50, 55, 59],  # G
        [50, 57, 62, 66],  # D
        [45, 52, 57, 61],  # A
        [47, 54, 59, 62],  # Bm
        [43, 50, 55, 59],  # G
        [40, 47, 52, 55],  # Em
        [42, 49, 54, 58],  # F#7
    ]
    for bar, ch in enumerate(chords):
        b0 = bar * 4.0
        c.strings_chord(b0, ch, 4.0, amp=0.095, cutoff=2350.0)
        # Bouncy adventure bass & harp
        for step in (0.0, 1.5, 2.0, 3.0):
            c.bass(b0 + step, ch[0] - 12, 0.48, amp=0.19)
        arp = [ch[0], ch[2], ch[3], ch[1], ch[2] + 12, ch[3], ch[2], ch[1]]
        for i, note in enumerate(arp):
            c.harp(b0 + i * 0.5, note, 1.3, amp=0.15, pan=-0.35 + (i % 4) * 0.22, bright=0.9)
        # Light marching frame drum
        c.taiko(b0 + 0.0, amp=0.22, low=True)
        c.taiko(b0 + 2.5, amp=0.16, low=False)
        for s in range(8):
            c.shaker(b0 + s * 0.5, 0.045 if s % 2 == 0 else 0.025, 0.25 if s % 2 == 0 else -0.25)

    melody = [
        (0.0, 71, 1.0), (1.0, 74, 0.5), (1.5, 76, 0.5), (2.0, 78, 1.5), (3.5, 76, 0.5),
        (4.0, 74, 1.0), (5.0, 71, 1.0), (6.0, 74, 2.0),
        (8.0, 78, 1.0), (9.0, 81, 1.0), (10.0, 83, 1.5), (11.5, 81, 0.5),
        (12.0, 78, 1.5), (13.5, 76, 0.5), (14.0, 73, 2.0),
        (16.0, 71, 1.0), (17.0, 74, 0.5), (17.5, 76, 0.5), (18.0, 78, 1.0), (19.0, 81, 1.0),
        (20.0, 79, 1.5), (21.5, 78, 0.5), (22.0, 76, 1.0), (23.0, 74, 1.0),
        (24.0, 76, 1.5), (25.5, 74, 0.5), (26.0, 71, 1.0), (27.0, 74, 1.0),
        (28.0, 73, 2.0), (30.0, 78, 1.0), (31.0, 76, 1.0),
    ]
    for b, m, d in melody:
        c.flute(b, m, d * 0.94, amp=0.14, pan=0.12)
        c.lead_anime(b, m, d * 0.9, amp=0.065, pan=-0.18, bright=2600.0)
    return c.finish(rev_wet=0.24, target_db=-3.6)


def compose_combat():
    """Anime Action Battle: Driving JRPG combat theme in D Minor (146 BPM, 8 bars)."""
    c = LoopComposer(bpm=146, bars=8, seed=303)
    chords = [
        [50, 53, 57, 62],  # Dm
        [46, 50, 53, 58],  # Bb
        [48, 52, 55, 60],  # C
        [45, 49, 52, 57],  # A
        [50, 53, 57, 62],  # Dm
        [46, 50, 53, 58],  # Bb
        [43, 46, 50, 55],  # Gm
        [45, 49, 52, 57],  # A7
    ]
    for bar, ch in enumerate(chords):
        b0 = bar * 4.0
        c.strings_chord(b0, ch, 4.0, amp=0.095, cutoff=3100.0)
        # Driving 8th-note heroic bass & staccato harp ostinato
        for i in range(8):
            c.bass(b0 + i * 0.5, ch[0] - 12 + (12 if i % 4 == 3 else 0), 0.36, amp=0.25 if i % 2 == 0 else 0.17)
            c.harp(b0 + i * 0.5, ch[i % 4] + 12, 0.45, amp=0.12, pan=-0.42 if i % 2 == 0 else 0.42, bright=0.95)
        # Energetic battle drums
        for k in (0.0, 1.5, 2.0, 3.5):
            c.taiko(b0 + k, amp=0.38 if k in (0.0, 2.0) else 0.26, low=True)
        c.snare(b0 + 1.0, 0.22)
        c.snare(b0 + 3.0, 0.24)
        if bar % 2 == 1:
            c.snare(b0 + 3.5, 0.18)
            c.taiko(b0 + 3.75, 0.25, low=False)
        for s in range(8):
            c.shaker(b0 + s * 0.5, 0.055 if s % 2 == 1 else 0.03, 0.3)

    # Heroic fast anime battle melody
    melody = [
        (0.0, 74, 0.75), (0.75, 76, 0.25), (1.0, 77, 1.0), (2.0, 81, 1.0), (3.0, 79, 0.5), (3.5, 77, 0.5),
        (4.0, 77, 1.0), (5.0, 74, 0.5), (5.5, 77, 0.5), (6.0, 82, 1.5), (7.5, 81, 0.5),
        (8.0, 79, 1.0), (9.0, 76, 0.5), (9.5, 79, 0.5), (10.0, 84, 1.0), (11.0, 81, 1.0),
        (12.0, 81, 1.5), (13.5, 79, 0.5), (14.0, 76, 1.0), (15.0, 73, 1.0),
        (16.0, 74, 0.75), (16.75, 77, 0.25), (17.0, 81, 1.0), (18.0, 86, 1.5), (19.5, 84, 0.5),
        (20.0, 82, 1.0), (21.0, 81, 0.5), (21.5, 79, 0.5), (22.0, 77, 1.0), (23.0, 74, 1.0),
        (24.0, 79, 1.0), (25.0, 82, 1.0), (26.0, 81, 1.0), (27.0, 79, 1.0),
        (28.0, 81, 2.0), (30.0, 79, 0.5), (30.5, 77, 0.5), (31.0, 76, 0.5), (31.5, 73, 0.5),
    ]
    for b, m, d in melody:
        c.lead_anime(b, m, d * 0.92, amp=0.155, pan=0.08, bright=4200.0)
        if d >= 1.0:
            c.celesta(b, m + 12 if m < 82 else m, 0.7, amp=0.06, pan=-0.22)
    return c.finish(rev_wet=0.20, target_db=-3.2)


def compose_boss():
    """Guardian Boss Battle: Epic intense D Harmonic Minor orchestral theme (156 BPM, 8 bars)."""
    c = LoopComposer(bpm=156, bars=8, seed=404)
    chords = [
        [50, 53, 57, 62],  # Dm
        [50, 53, 57, 62],  # Dm
        [46, 50, 53, 58],  # Bb
        [45, 49, 52, 57],  # A7 (harmonic minor tension!)
        [43, 46, 50, 55],  # Gm
        [46, 50, 53, 58],  # Bb
        [44, 50, 53, 59],  # G#dim7
        [45, 49, 52, 57],  # A7
    ]
    for bar, ch in enumerate(chords):
        b0 = bar * 4.0
        # Massive dark orchestral string choir
        c.strings_chord(b0, ch, 4.0, amp=0.115, cutoff=3600.0)
        c.strings_chord(b0, [m + 12 for m in ch[:3]], 4.0, amp=0.055, cutoff=2800.0)
        # Galloping 16th-feel heavy boss bass + taiko war drums
        for i in range(8):
            c.bass(b0 + i * 0.5, ch[0] - 12 + (12 if i % 4 == 2 else 0), 0.34, amp=0.28)
            c.harp(b0 + i * 0.5, ch[(i * 2) % 4] + 12, 0.35, amp=0.13, pan=-0.45 if i % 2 == 0 else 0.45, bright=0.98)
        for k in (0.0, 0.5, 1.5, 2.0, 2.5, 3.5):
            c.taiko(b0 + k, amp=0.46 if k in (0.0, 2.0) else 0.30, low=True)
        c.snare(b0 + 1.0, 0.28)
        c.snare(b0 + 3.0, 0.28)
        if bar in (3, 7):
            for fill in (2.5, 2.75, 3.0, 3.25, 3.5, 3.75):
                c.taiko(b0 + fill, 0.32, low=(fill < 3.2))

    # Dramatic anime boss lead (D harmonic minor: D E F G A Bb C# D)
    melody = [
        (0.0, 74, 1.5), (1.5, 77, 0.5), (2.0, 81, 1.0), (3.0, 82, 0.5), (3.5, 81, 0.5),
        (4.0, 85, 1.5), (5.5, 86, 0.5), (6.0, 81, 2.0),
        (8.0, 82, 1.0), (9.0, 81, 0.5), (9.5, 79, 0.5), (10.0, 77, 1.0), (11.0, 74, 1.0),
        (12.0, 76, 1.5), (13.5, 77, 0.5), (14.0, 73, 2.0),
        (16.0, 79, 1.0), (17.0, 82, 0.5), (17.5, 86, 0.5), (18.0, 85, 1.0), (19.0, 82, 1.0),
        (20.0, 81, 1.5), (21.5, 79, 0.5), (22.0, 77, 1.0), (23.0, 76, 1.0),
        (24.0, 77, 1.0), (25.0, 80, 1.0), (26.0, 83, 1.0), (27.0, 86, 1.0),
        (28.0, 85, 2.0), (30.0, 81, 1.0), (31.0, 85, 1.0),
    ]
    for b, m, d in melody:
        c.lead_anime(b, m, d * 0.94, amp=0.165, pan=0.05, bright=4800.0)
        c.lead_anime(b, m - 12, d * 0.90, amp=0.085, pan=-0.12, bright=2400.0)
    return c.finish(rev_wet=0.22, target_db=-3.0)


def write_stereo_wav(path, L, R):
    inter = np.empty(len(L) * 2, dtype="<i2")
    inter[0::2] = np.clip(np.round(L * 32767.0), -32768, 32767).astype("<i2")
    inter[1::2] = np.clip(np.round(R * 32767.0), -32768, 32767).astype("<i2")
    n_bytes = inter.nbytes
    with open(path, "wb") as f:
        f.write(b"RIFF")
        f.write((n_bytes + 36).to_bytes(4, "little"))
        f.write(b"WAVEfmt ")
        f.write((16).to_bytes(4, "little"))
        f.write((1).to_bytes(2, "little"))
        f.write((2).to_bytes(2, "little"))  # stereo
        f.write((SR).to_bytes(4, "little"))
        f.write((SR * 4).to_bytes(4, "little"))
        f.write((4).to_bytes(2, "little"))
        f.write((16).to_bytes(2, "little"))
        f.write(b"data")
        f.write(n_bytes.to_bytes(4, "little"))
        f.write(inter.tobytes())


def main():
    ensure_dirs()
    tracks = {
        "village": compose_village,
        "explore": compose_explore,
        "combat": compose_combat,
        "boss": compose_boss,
    }
    total = 0
    for name, fn in tracks.items():
        L, R = fn()
        wav = os.path.join(TMP_DIR, f"{name}.wav")
        ogg = os.path.join(OUT_DIR, f"{name}.ogg")
        write_stereo_wav(wav, L, R)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libvorbis", "-q:a", "4", ogg],
            check=True,
        )
        sz = os.path.getsize(ogg)
        total += sz
        print(f"  {name}.ogg: {len(L)/SR:.2f}s ({sz/1024:.1f} KB)")
    for f in os.listdir(TMP_DIR):
        os.remove(os.path.join(TMP_DIR, f))
    os.rmdir(TMP_DIR)
    print(f"OK: 4 trilhas dinâmicas geradas em {OUT_DIR} ({total/1024:.1f} KB total)")


if __name__ == "__main__":
    main()
