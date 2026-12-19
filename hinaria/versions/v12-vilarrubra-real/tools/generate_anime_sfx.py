import os
import math
import subprocess
import numpy as np
from scipy import signal

SR = 44100
OUT_DIR = os.path.join("assets", "sfx")
TMP_DIR = os.path.join(".tmp_sfx_wav")


def ensure_dirs():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)


def butter_filter(x, btype, cutoff, order=4, sr=SR):
    nyq = sr * 0.5
    if isinstance(cutoff, (tuple, list)):
        wn = [max(10.0, min(nyq * 0.96, c)) / nyq for c in cutoff]
        if wn[0] >= wn[1]:
            wn[1] = min(0.98, wn[0] + 0.02)
    else:
        wn = max(10.0, min(nyq * 0.96, cutoff)) / nyq
    sos = signal.butter(order, wn, btype=btype, output="sos")
    return signal.sosfilt(sos, x)


def pink_noise(n, rng):
    white = rng.standard_normal(n)
    b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]
    a = [1.0, -2.494956002, 2.017265875, -0.522189400]
    y = signal.lfilter(b, a, white)
    m = np.max(np.abs(y)) + 1e-9
    return y / m


def env_ad(n, attack_s, decay_pow=2.0, sr=SR):
    a = max(1, int(attack_s * sr))
    e = np.ones(n, dtype=np.float64)
    if a < n:
        e[:a] = np.linspace(0.0, 1.0, a) ** 0.8
        rem = n - a
        e[a:] = (np.linspace(1.0, 0.0, rem)) ** decay_pow
    else:
        e = np.linspace(0.0, 1.0, n)
    return e


def env_exp(n, attack_s, tau_s, sr=SR):
    t = np.arange(n, dtype=np.float64) / sr
    att = np.minimum(1.0, t / max(1e-4, attack_s))
    dec = np.exp(-np.maximum(0.0, t - attack_s) / max(1e-4, tau_s))
    fade = np.ones(n)
    fn = min(n, int(0.015 * sr))
    fade[-fn:] = np.linspace(1.0, 0.0, fn)
    return att * dec * fade


class StudioTrack:
    def __init__(self, dur_s, seed):
        self.n = int(dur_s * SR)
        self.buf = np.zeros(self.n, dtype=np.float64)
        self.rng = np.random.default_rng(seed)

    def add(self, t_s, arr, gain=1.0):
        idx = int(round(t_s * SR))
        if idx >= self.n or len(arr) == 0:
            return
        if idx < 0:
            arr = arr[-idx:]
            idx = 0
        end = min(self.n, idx + len(arr))
        self.buf[idx:end] += arr[: end - idx] * gain

    def sine_sweep(self, t_s, dur_s, f0, f1, amp=0.5, attack=0.003, decay_pow=2.2, fm_amt=0.0, fm_ratio=2.0, curve=1.8):
        n = max(4, int(dur_s * SR))
        u = np.linspace(0.0, 1.0, n)
        freq = f0 * ((f1 / max(1.0, f0)) ** (u ** curve))
        ph = 2.0 * np.pi * np.cumsum(freq) / SR
        if fm_amt > 0:
            mod = fm_amt * ((1.0 - u) ** 2.0) * np.sin(ph * fm_ratio)
            y = np.sin(ph + mod)
        else:
            y = np.sin(ph)
        self.add(t_s, y * env_ad(n, attack, decay_pow), amp)

    def sub_punch(self, t_s, f_start=145.0, f_end=38.0, dur_s=0.28, amp=0.85):
        self.sine_sweep(t_s, dur_s, f_start, f_end, amp=amp, attack=0.0015, decay_pow=2.4, curve=0.42)
        # transient click
        n_click = int(0.018 * SR)
        click = butter_filter(self.rng.standard_normal(n_click), "bandpass", (900, 4800), order=2)
        click *= env_exp(n_click, 0.0008, 0.004)
        self.add(t_s, click, amp * 0.55)

    def whoosh(self, t_s, dur_s, f0=350.0, f1=2800.0, amp=0.65, peak_pos=0.35, q=2.0, color="pink"):
        n = max(16, int(dur_s * SR))
        noise = pink_noise(n, self.rng) if color == "pink" else self.rng.standard_normal(n)
        # Time-varying SVF bandpass
        u = np.linspace(0.0, 1.0, n)
        # Bell-shaped frequency arc or monotonic sweep
        freqs = f0 * ((f1 / max(20.0, f0)) ** u)
        freqs = np.clip(freqs, 40.0, SR * 0.44)
        out = np.zeros(n, dtype=np.float64)
        lp = 0.0
        bp = 0.0
        inv_q = 1.0 / max(0.5, q)
        f_coeff = 2.0 * np.sin(np.pi * freqs / SR)
        for i in range(n):
            hp = noise[i] - lp - inv_q * bp
            bp += f_coeff[i] * hp
            lp += f_coeff[i] * bp
            out[i] = bp
        # Smooth envelope peaking at peak_pos
        p = max(1, int(n * peak_pos))
        e = np.zeros(n)
        e[:p] = np.sin(np.linspace(0, np.pi * 0.5, p)) ** 1.3
        e[p:] = np.cos(np.linspace(0, np.pi * 0.5, n - p)) ** 1.8
        m = np.max(np.abs(out)) + 1e-9
        self.add(t_s, (out / m) * e, amp)

    def steel_ring(self, t_s, base_f=920.0, dur_s=0.55, amp=0.4, bright=1.0):
        # Real steel bar inharmonic modal ratios + anime high shimmer
        ratios = [1.0, 1.503, 2.756, 4.18, 5.404, 7.21, 8.933]
        weights = [0.7, 0.55, 0.85, 0.5, 0.42 * bright, 0.28 * bright, 0.18 * bright]
        taus = [0.22, 0.19, 0.16, 0.13, 0.11, 0.085, 0.07]
        n = int(dur_s * SR)
        t = np.arange(n, dtype=np.float64) / SR
        y = np.zeros(n)
        for r, w, tau in zip(ratios, weights, taus):
            f = base_f * r
            if f > SR * 0.45:
                continue
            # Detuned pair for natural metallic shimmer
            f2 = f * (1.0 + 0.0028 * (0.5 + self.rng.random()))
            e = env_exp(n, 0.0012, tau * (dur_s / 0.55))
            # Subtle pitch drop on attack
            ph1 = 2 * np.pi * (f * t + 0.008 * f * (1 - np.exp(-t / 0.015)) * 0.015)
            ph2 = 2 * np.pi * f2 * t
            y += w * e * (0.65 * np.sin(ph1) + 0.35 * np.sin(ph2))
        # High scrape transient
        n_sc = min(n, int(0.08 * SR))
        sc = butter_filter(self.rng.standard_normal(n_sc), "bandpass", (3200, 12000), order=3)
        sc *= env_exp(n_sc, 0.001, 0.022)
        y[:n_sc] += sc * 0.45 * bright
        self.add(t_s, y, amp)

    def harp_pluck(self, t_s, freq, dur_s=1.1, amp=0.32, brightness=0.88):
        # Karplus-Strong physical string model
        n = int(dur_s * SR)
        period = max(4, int(round(SR / freq)))
        # Excitation: filtered noise + gentle sine impulse
        exc = self.rng.standard_normal(period)
        exc = butter_filter(exc, "lowpass", min(14000, freq * 8.0), order=2)
        exc /= np.max(np.abs(exc)) + 1e-9
        buf = np.zeros(n, dtype=np.float64)
        buf[:period] = exc
        decay = 0.9965 - (0.003 * (1.0 - brightness))
        c1 = 0.5 + 0.38 * brightness
        c2 = 1.0 - c1
        for i in range(period, n):
            buf[i] = decay * (c1 * buf[i - period] + c2 * buf[i - period + 1])
        # Smooth tail & attack
        att = min(n, int(0.003 * SR))
        buf[:att] *= np.linspace(0.0, 1.0, att)
        tail = min(n, int(0.06 * SR))
        buf[-tail:] *= np.linspace(1.0, 0.0, tail)
        # Add subtle celesta/shimmer octave
        t = np.arange(n) / SR
        shimmer = 0.14 * np.sin(2 * np.pi * freq * 2.0 * t) * env_exp(n, 0.004, dur_s * 0.35)
        self.add(t_s, buf + shimmer, amp)

    def crystal_bell(self, t_s, freq, dur_s=0.95, amp=0.28):
        n = int(dur_s * SR)
        t = np.arange(n, dtype=np.float64) / SR
        partials = [(1.0, 1.0, 1.0), (2.001, 0.42, 0.72), (3.004, 0.18, 0.48), (4.01, 0.1, 0.32), (5.42, 0.06, 0.2)]
        y = np.zeros(n)
        for r, w, d_fac in partials:
            f = freq * r
            if f > SR * 0.46:
                continue
            # Chorused shimmer pair
            y += w * env_exp(n, 0.003, dur_s * 0.32 * d_fac) * (
                0.6 * np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * (f * 1.0022) * t + 0.7)
            )
        self.add(t_s, y, amp)

    def sparkle_burst(self, t_s, count=12, spread_s=0.35, f_min=1800.0, f_max=5800.0, amp=0.14):
        # Anime magical stardust / ice crystals
        scale = [1.0, 1.125, 1.25, 1.406, 1.5, 1.687, 1.875, 2.0]  # Lydian sparkle
        for i in range(count):
            dt = self.rng.random() * spread_s
            base = f_min * (2.0 ** (self.rng.random() * math.log2(f_max / f_min)))
            f = base * scale[i % len(scale)]
            f = min(f, 11500.0)
            dur = 0.14 + 0.24 * self.rng.random()
            self.crystal_bell(t_s + dt, f, dur, amp * (0.55 + 0.45 * self.rng.random()))

    def crackle(self, t_s, dur_s, density=45, f_band=(2400, 9500), amp=0.35):
        n = int(dur_s * SR)
        y = np.zeros(n)
        count = max(3, int(dur_s * density))
        for _ in range(count):
            pos = int(self.rng.random() * max(1, n - 400))
            plen = int((0.004 + 0.012 * self.rng.random()) * SR)
            end = min(n, pos + plen)
            burst = self.rng.standard_normal(end - pos) * env_exp(end - pos, 0.0005, 0.0025)
            y[pos:end] += burst * (0.4 + 0.6 * self.rng.random())
        y = butter_filter(y, "bandpass", f_band, order=3)
        y *= env_ad(n, 0.015, 1.3)
        m = np.max(np.abs(y)) + 1e-9
        self.add(t_s, y / m, amp)

    def fire_roar(self, t_s, dur_s, amp=0.65, low_cut=140, high_cut=1400):
        n = int(dur_s * SR)
        t = np.arange(n) / SR
        p = pink_noise(n, self.rng)
        roar = butter_filter(p, "bandpass", (low_cut, high_cut), order=3)
        # Organic flame flicker LFO
        lfo = 0.65 + 0.35 * np.sin(2 * np.pi * (8.5 + 3.0 * np.sin(2 * np.pi * 1.7 * t)) * t)
        roar *= lfo * env_ad(n, 0.045, 1.6)
        m = np.max(np.abs(roar)) + 1e-9
        self.add(t_s, roar / m, amp)
        self.crackle(t_s + 0.02, dur_s * 0.85, density=55, f_band=(2800, 10500), amp=amp * 0.42)

    def formant_growl(self, t_s, dur_s, f0_start, f0_end, formants=(420, 950, 2100), amp=0.55):
        n = int(dur_s * SR)
        u = np.linspace(0.0, 1.0, n)
        f0 = f0_start * ((f0_end / max(20.0, f0_start)) ** u)
        # Sawtooth + breathy noise excitation
        ph = np.cumsum(f0 / SR)
        saw = 2.0 * (ph % 1.0) - 1.0
        breath = self.rng.standard_normal(n) * 0.25
        src = saw + breath
        y = np.zeros(n)
        for idx, fc in enumerate(formants):
            bw = fc * 0.28
            band = butter_filter(src, "bandpass", (max(60, fc - bw), min(12000, fc + bw)), order=2)
            y += band * (1.0 / (1.0 + 0.55 * idx))
        y *= env_ad(n, 0.035, 1.5)
        m = np.max(np.abs(y)) + 1e-9
        self.add(t_s, y / m, amp)

    def wood_tap(self, t_s, freq=260.0, dur_s=0.14, amp=0.55):
        n = int(dur_s * SR)
        t = np.arange(n) / SR
        y = (
            0.75 * np.sin(2 * np.pi * freq * t) * env_exp(n, 0.001, 0.026)
            + 0.45 * np.sin(2 * np.pi * freq * 1.62 * t) * env_exp(n, 0.001, 0.016)
            + 0.22 * np.sin(2 * np.pi * freq * 2.85 * t) * env_exp(n, 0.001, 0.009)
        )
        tap = butter_filter(self.rng.standard_normal(n), "bandpass", (500, 2800), order=2) * env_exp(n, 0.0006, 0.007)
        self.add(t_s, y + tap * 0.35, amp)

    def shimmer_tail(self, wet=0.18, decay_s=0.45):
        # Lush damped algorithmic mini-reverb for magical anime polish
        ir_n = int(decay_s * SR)
        t = np.arange(ir_n) / SR
        ir = self.rng.standard_normal(ir_n) * np.exp(-t / (decay_s * 0.28))
        # High frequency damping over time
        ir_lo = butter_filter(ir, "lowpass", 3600, order=2)
        ir_hi = butter_filter(ir, "highpass", 3600, order=2) * np.exp(-t / (decay_s * 0.11))
        ir = ir_lo + ir_hi * 0.55
        ir[: int(0.012 * SR)] = 0.0  # pre-delay
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        rev = signal.fftconvolve(self.buf, ir, mode="full")[: self.n]
        self.buf = self.buf + rev * wet

    def master(self, drive=1.18, peak_db=-1.2):
        y = self.buf.copy()
        # DC block
        y = butter_filter(y, "highpass", 28.0, order=2)
        # Warm soft saturation
        y = np.tanh(y * drive) / np.tanh(drive)
        # Fade in/out to prevent any clicks
        fi = min(len(y), int(0.002 * SR))
        fo = min(len(y), int(0.018 * SR))
        y[:fi] *= np.linspace(0.0, 1.0, fi)
        y[-fo:] *= np.linspace(1.0, 0.0, fo)
        peak = np.max(np.abs(y))
        target = 10.0 ** (peak_db / 20.0)
        if peak > 1e-6:
            y = y * (target / peak)
        return np.clip(y, -0.99, 0.99)


def build_all():
    sounds = {}

    def make(key, dur, fn, wet=0.0, wet_dec=0.4, drive=1.15):
        seed = sum((i + 1) * ord(c) * 131 for i, c in enumerate(key)) + 777
        tr = StudioTrack(dur, seed)
        fn(tr)
        if wet > 0:
            tr.shimmer_tail(wet=wet, decay_s=wet_dec)
        sounds[key] = tr.master(drive=drive)

    # ==================== COMBATE: CAVALEIRO ====================
    make("kn0", 0.72, lambda s: (
        s.whoosh(0.0, 0.22, 260, 2600, 0.72, peak_pos=0.45, q=1.5),
        s.sub_punch(0.095, 165, 36, 0.34, 0.95),
        s.steel_ring(0.098, 680, 0.56, 0.52, bright=1.25),
        s.crackle(0.10, 0.22, 35, (1800, 6500), 0.35),
    ), wet=0.14, wet_dec=0.38, drive=1.35)

    make("kn1", 1.15, lambda s: (
        s.sub_punch(0.0, 130, 42, 0.35, 0.8),
        s.formant_growl(0.02, 0.92, 138, 175, (480, 1180, 2400), 0.42),
        [s.sine_sweep(0.02, 0.95, f * 0.92, f, 0.22, 0.06, 1.8, fm_amt=1.1, fm_ratio=2.0) for f in (146.8, 220.0, 293.7, 440.0)],
        s.whoosh(0.03, 0.85, 320, 1800, 0.45, peak_pos=0.25, q=1.2),
        s.sparkle_burst(0.12, 8, 0.45, 1400, 3800, 0.09),
    ), wet=0.22, wet_dec=0.55, drive=1.25)

    make("kn2", 1.25, lambda s: (
        s.sub_punch(0.0, 140, 48, 0.24, 0.75),
        s.steel_ring(0.0, 880, 0.65, 0.52, bright=1.1),
        s.steel_ring(0.10, 660, 0.68, 0.42, bright=1.0),
        [s.crystal_bell(0.08 + i * 0.055, f, 0.95, 0.22) for i, f in enumerate((293.7, 440.0, 587.3, 880.0))],
        s.whoosh(0.04, 0.62, 500, 2900, 0.32, peak_pos=0.35, q=1.8),
    ), wet=0.24, wet_dec=0.55, drive=1.18)

    make("slash", 0.46, lambda s: (
        s.whoosh(0.0, 0.19, 480, 5200, 0.82, peak_pos=0.36, q=1.7),
        s.steel_ring(0.045, 1280, 0.36, 0.34, bright=1.45),
    ), wet=0.10, wet_dec=0.28, drive=1.22)

    # ==================== COMBATE: PALADINO / ARQUEIRO ====================
    make("pa0", 0.78, lambda s: (
        s.harp_pluck(0.0, 220.0, 0.35, 0.68, brightness=0.92),
        s.whoosh(0.01, 0.22, 1100, 6200, 0.75, peak_pos=0.28, q=2.6),
        s.sub_punch(0.12, 190, 52, 0.22, 0.72),
        s.crystal_bell(0.13, 1480.0, 0.58, 0.30),
        s.crystal_bell(0.16, 2217.5, 0.48, 0.20),
    ), wet=0.18, wet_dec=0.42, drive=1.2)

    make("pa1", 0.95, lambda s: (
        s.whoosh(0.0, 0.65, 3200, 850, 0.50, peak_pos=0.3, q=1.4),
        [(s.whoosh(i * 0.062, 0.16, 4200 - i * 110, 950, 0.46, peak_pos=0.3, q=2.8),
          s.sub_punch(i * 0.062 + 0.11, 210 + (i % 3) * 28, 58, 0.12, 0.36),
          s.wood_tap(i * 0.062 + 0.115, 420 + i * 25, 0.08, 0.28)) for i in range(9)],
    ), wet=0.14, wet_dec=0.35, drive=1.22)

    make("pa2", 0.78, lambda s: (
        s.whoosh(0.0, 0.30, 420, 3200, 0.72, peak_pos=0.32, q=1.8),
        s.whoosh(0.14, 0.32, 2600, 480, 0.58, peak_pos=0.35, q=1.6),
        [s.harp_pluck(0.03 + i * 0.048, f, 0.58, 0.24, 0.94) for i, f in enumerate((440.0, 659.3, 880.0, 1108.7, 1318.5))],
        s.sparkle_burst(0.08, 7, 0.35, 2200, 5200, 0.10),
    ), wet=0.22, wet_dec=0.45, drive=1.15)

    make("bow", 0.28, lambda s: (
        s.harp_pluck(0.0, 195.0, 0.24, 0.72, brightness=0.88),
        s.whoosh(0.008, 0.18, 3400, 1150, 0.65, peak_pos=0.25, q=2.5),
    ), wet=0.08, wet_dec=0.22, drive=1.18)

    # ==================== COMBATE: FEITICEIRO ====================
    make("so0", 0.95, lambda s: (
        s.sine_sweep(0.0, 0.22, 420, 72, 0.62, 0.004, 2.0, fm_amt=1.4, fm_ratio=1.5),
        s.fire_roar(0.02, 0.85, 0.78, 130, 1800),
        s.sub_punch(0.10, 135, 38, 0.32, 0.82),
        s.sparkle_burst(0.04, 6, 0.32, 1600, 4200, 0.09),
    ), wet=0.18, wet_dec=0.45, drive=1.32)

    make("so1", 1.32, lambda s: (
        # Anime vacuum suck-in before detonation
        s.whoosh(0.0, 0.09, 1400, 220, 0.62, peak_pos=0.85, q=1.5),
        s.sub_punch(0.065, 175, 28, 0.58, 1.0),
        s.fire_roar(0.055, 1.15, 0.88, 90, 2200),
        s.crackle(0.18, 0.72, 65, (1600, 8500), 0.45),
        s.crystal_bell(0.07, 146.8, 0.85, 0.22),
    ), wet=0.24, wet_dec=0.62, drive=1.42)

    make("so2", 1.18, lambda s: (
        s.whoosh(0.0, 0.72, 320, 3800, 0.62, peak_pos=0.55, q=1.9),
        [s.sine_sweep(0.02, 1.05, f * 0.5, f, 0.24, 0.08, 1.6, fm_amt=1.8, fm_ratio=2.005) for f in (146.8, 220.0, 329.6, 587.3)],
        s.sparkle_burst(0.15, 14, 0.65, 1800, 6200, 0.14),
        s.sub_punch(0.18, 120, 40, 0.38, 0.65),
    ), wet=0.28, wet_dec=0.62, drive=1.22)

    make("ember", 0.36, lambda s: (
        s.whoosh(0.0, 0.26, 380, 2100, 0.68, peak_pos=0.28, q=1.6),
        s.sine_sweep(0.0, 0.24, 240, 82, 0.48, 0.004, 2.2, fm_amt=1.3, fm_ratio=1.45),
        s.crackle(0.015, 0.24, 48, (2600, 9200), 0.38),
    ), wet=0.10, wet_dec=0.25, drive=1.25)

    # ==================== COMBATE: DRUIDA ====================
    make("dr0", 0.96, lambda s: (
        s.whoosh(0.0, 0.24, 900, 6800, 0.65, peak_pos=0.35, q=2.4),
        s.sine_sweep(0.0, 0.28, 2100, 440, 0.36, 0.003, 2.0, fm_amt=0.9, fm_ratio=2.0),
        s.sub_punch(0.095, 195, 52, 0.22, 0.68),
        s.sparkle_burst(0.08, 14, 0.42, 2000, 6800, 0.16),
        s.crackle(0.09, 0.30, 60, (4200, 12000), 0.42),
    ), wet=0.24, wet_dec=0.52, drive=1.18)

    make("dr1", 1.55, lambda s: (
        [s.harp_pluck(i * 0.072, f, 1.15, 0.30, 0.95) for i, f in enumerate((392.0, 493.9, 587.3, 740.0, 880.0, 1174.7))],
        [s.crystal_bell(0.08 + i * 0.095, f, 1.10, 0.18) for i, f in enumerate((784.0, 987.8, 1174.7, 1568.0))],
        s.whoosh(0.05, 0.95, 900, 2800, 0.24, peak_pos=0.45, q=1.3),
        s.sparkle_burst(0.18, 12, 0.75, 2200, 5800, 0.10),
    ), wet=0.30, wet_dec=0.72, drive=1.08)

    make("dr2", 1.12, lambda s: (
        s.sub_punch(0.0, 150, 36, 0.38, 0.88),
        s.whoosh(0.0, 0.72, 5400, 420, 0.72, peak_pos=0.22, q=1.5),
        s.crackle(0.03, 0.55, 85, (3800, 12500), 0.52),
        s.sparkle_burst(0.04, 22, 0.58, 1800, 7200, 0.18),
        [s.crystal_bell(0.04 + i * 0.045, f, 0.82, 0.22) for i, f in enumerate((1174.7, 1760.0, 2349.3, 1568.0))],
    ), wet=0.28, wet_dec=0.60, drive=1.24)

    make("frost", 0.38, lambda s: (
        s.whoosh(0.0, 0.26, 4800, 1300, 0.58, peak_pos=0.25, q=2.2),
        s.crystal_bell(0.01, 1568.0, 0.32, 0.26),
        s.crystal_bell(0.05, 2093.0, 0.28, 0.20),
        s.crackle(0.0, 0.18, 45, (4500, 12000), 0.30),
    ), wet=0.14, wet_dec=0.30, drive=1.15)

    # ==================== COMBATE: GERAL ====================
    make("impact", 0.30, lambda s: (
        s.sub_punch(0.0, 175, 44, 0.22, 0.92),
        s.whoosh(0.0, 0.14, 2400, 260, 0.55, peak_pos=0.12, q=1.2),
    ), wet=0.08, wet_dec=0.22, drive=1.35)

    make("finisher", 0.88, lambda s: (
        s.sub_punch(0.0, 185, 34, 0.36, 0.95),
        s.steel_ring(0.015, 920, 0.58, 0.45, bright=1.35),
        [s.crystal_bell(0.06 + i * 0.048, f, 0.72, 0.24) for i, f in enumerate((659.3, 987.8, 1318.5, 1975.5))],
        s.sparkle_burst(0.08, 10, 0.40, 2200, 6000, 0.12),
    ), wet=0.24, wet_dec=0.52, drive=1.32)

    make("critical", 0.58, lambda s: (
        s.steel_ring(0.0, 1480, 0.42, 0.48, bright=1.55),
        s.sub_punch(0.012, 220, 44, 0.26, 0.88),
        s.crystal_bell(0.035, 1760.0, 0.48, 0.32),
        s.crystal_bell(0.065, 2637.0, 0.42, 0.22),
    ), wet=0.18, wet_dec=0.38, drive=1.32)

    make("dodge", 0.44, lambda s: (
        s.whoosh(0.0, 0.34, 380, 2400, 0.72, peak_pos=0.35, q=1.5),
        s.whoosh(0.08, 0.30, 1800, 300, 0.52, peak_pos=0.30, q=1.4),
        s.crackle(0.03, 0.20, 28, (1200, 4200), 0.20),
    ), wet=0.10, wet_dec=0.26, drive=1.15)

    make("perfect", 0.86, lambda s: (
        # Time-warp anime perfect dodge!
        s.whoosh(0.0, 0.30, 2800, 240, 0.62, peak_pos=0.28, q=1.8),
        s.sine_sweep(0.0, 0.26, 320, 75, 0.48, 0.005, 1.8),
        [s.crystal_bell(0.03 + i * 0.052, f, 0.76, 0.32) for i, f in enumerate((987.8, 1480.0, 1975.5, 2960.0))],
        s.sparkle_burst(0.08, 10, 0.38, 2600, 7200, 0.12),
    ), wet=0.26, wet_dec=0.55, drive=1.15)

    make("hurt", 0.42, lambda s: (
        s.sub_punch(0.0, 190, 48, 0.26, 0.88),
        s.whoosh(0.01, 0.28, 1250, 210, 0.65, peak_pos=0.15, q=1.2),
        s.sine_sweep(0.01, 0.28, 145, 65, 0.42, 0.004, 2.0, fm_amt=2.0, fm_ratio=1.35),
    ), wet=0.08, wet_dec=0.22, drive=1.38)

    make("block", 0.54, lambda s: (
        s.sub_punch(0.0, 165, 55, 0.20, 0.78),
        s.steel_ring(0.004, 1020, 0.48, 0.62, bright=1.3),
        s.crackle(0.01, 0.16, 40, (3500, 10000), 0.30),
    ), wet=0.14, wet_dec=0.32, drive=1.28)

    make("replay", 1.48, lambda s: (
        s.whoosh(0.0, 0.62, 260, 2800, 0.58, peak_pos=0.65, q=1.6),
        [s.harp_pluck(0.08 + i * 0.068, f, 0.88, 0.26, 0.92) for i, f in enumerate((987.8, 740.0, 659.3, 493.9, 370.0))],
        s.crystal_bell(0.42, 987.8, 1.0, 0.34),
        s.sparkle_burst(0.35, 10, 0.65, 2000, 5600, 0.11),
    ), wet=0.28, wet_dec=0.68, drive=1.12)

    make("revive", 1.68, lambda s: (
        s.sine_sweep(0.0, 0.85, 196.0, 98.0, 0.38, 0.04, 1.6),
        [s.harp_pluck(0.18 + i * 0.095, f, 1.25, 0.28, 0.94) for i, f in enumerate((329.6, 415.3, 493.9, 659.3, 830.6, 987.8))],
        [s.crystal_bell(0.28 + i * 0.11, f, 1.18, 0.20) for i, f in enumerate((659.3, 987.8, 1318.5))],
        s.sparkle_burst(0.25, 14, 0.85, 2000, 5800, 0.10),
    ), wet=0.32, wet_dec=0.78, drive=1.10)

    make("defeat", 0.64, lambda s: (
        s.sub_punch(0.0, 145, 36, 0.28, 0.72),
        s.whoosh(0.05, 0.48, 920, 160, 0.55, peak_pos=0.22, q=1.4),
        s.sparkle_burst(0.06, 12, 0.38, 1400, 4800, 0.13),
    ), wet=0.20, wet_dec=0.45, drive=1.20)

    make("warning", 0.38, lambda s: (
        s.crystal_bell(0.0, 740.0, 0.22, 0.45),
        s.crystal_bell(0.085, 987.8, 0.28, 0.52),
        s.steel_ring(0.085, 1480.0, 0.26, 0.26, bright=1.5),
    ), wet=0.14, wet_dec=0.28, drive=1.22)

    # ==================== COMBATE: MONSTROS ====================
    make("rat", 0.30, lambda s: (
        s.whoosh(0.0, 0.20, 3400, 820, 0.62, peak_pos=0.22, q=1.8),
        s.sine_sweep(0.0, 0.13, 1250, 2350, 0.34, 0.004, 1.8, fm_amt=1.5, fm_ratio=1.7),
        s.sine_sweep(0.09, 0.14, 1750, 820, 0.28, 0.004, 2.0, fm_amt=1.2, fm_ratio=1.5),
    ), wet=0.06, wet_dec=0.18, drive=1.25)

    make("bandit", 0.56, lambda s: (
        s.whoosh(0.0, 0.26, 420, 2600, 0.68, peak_pos=0.35, q=1.6),
        s.sub_punch(0.08, 210, 56, 0.22, 0.65),
        s.steel_ring(0.085, 620, 0.42, 0.38, bright=1.15),
    ), wet=0.10, wet_dec=0.28, drive=1.28)

    make("skeleton", 0.40, lambda s: (
        s.whoosh(0.0, 0.30, 3900, 520, 0.68, peak_pos=0.25, q=2.0),
        [s.wood_tap(i * 0.042, 620 + i * 115, 0.08, 0.38) for i in range(5)],
        s.steel_ring(0.06, 1340, 0.28, 0.22, bright=1.4),
    ), wet=0.16, wet_dec=0.35, drive=1.22)

    make("troll", 0.84, lambda s: (
        s.sub_punch(0.0, 125, 28, 0.46, 0.98),
        s.sub_punch(0.11, 105, 24, 0.48, 0.92),
        s.formant_growl(0.02, 0.58, 92, 62, (280, 680, 1450), 0.48),
        s.crackle(0.07, 0.55, 55, (400, 2400), 0.55),
    ), wet=0.18, wet_dec=0.45, drive=1.42)

    make("orc", 0.66, lambda s: (
        s.formant_growl(0.0, 0.46, 125, 68, (340, 820, 1750), 0.56),
        s.whoosh(0.02, 0.28, 320, 2100, 0.66, peak_pos=0.38, q=1.5),
        s.sub_punch(0.095, 160, 38, 0.30, 0.88),
        s.steel_ring(0.105, 440, 0.46, 0.36, bright=1.0),
    ), wet=0.14, wet_dec=0.35, drive=1.38)

    # ==================== INTERFACE (ANIME RPG UI) ====================
    make("click", 0.09, lambda s: (
        s.wood_tap(0.0, 680.0, 0.06, 0.45),
        s.crystal_bell(0.0, 1760.0, 0.07, 0.18),
    ), wet=0.0, drive=1.05)

    make("open", 0.38, lambda s: (
        s.whoosh(0.0, 0.16, 650, 2400, 0.22, peak_pos=0.4, q=1.4),
        s.crystal_bell(0.0, 587.3, 0.30, 0.28),
        s.crystal_bell(0.055, 880.0, 0.32, 0.30),
    ), wet=0.12, wet_dec=0.28, drive=1.06)

    make("close", 0.30, lambda s: (
        s.whoosh(0.0, 0.14, 1800, 520, 0.20, peak_pos=0.35, q=1.4),
        s.crystal_bell(0.0, 740.0, 0.24, 0.26),
        s.crystal_bell(0.045, 493.9, 0.25, 0.26),
    ), wet=0.10, wet_dec=0.22, drive=1.06)

    make("start", 1.42, lambda s: (
        [s.harp_pluck(i * 0.068, f, 1.15, 0.30, 0.95) for i, f in enumerate((293.7, 440.0, 587.3, 740.0, 880.0, 1174.7))],
        s.crystal_bell(0.32, 1174.7, 1.05, 0.28),
        s.crystal_bell(0.38, 1760.0, 0.95, 0.18),
        s.sparkle_burst(0.28, 10, 0.65, 2200, 5800, 0.09),
    ), wet=0.28, wet_dec=0.68, drive=1.08)

    make("target", 0.18, lambda s: (
        s.crystal_bell(0.0, 1174.7, 0.12, 0.30),
        s.crystal_bell(0.042, 1760.0, 0.13, 0.34),
    ), wet=0.06, wet_dec=0.14, drive=1.08)

    make("deny", 0.20, lambda s: (
        s.wood_tap(0.0, 220.0, 0.11, 0.50),
        s.wood_tap(0.07, 165.0, 0.12, 0.55),
    ), wet=0.0, drive=1.08)

    make("save", 0.52, lambda s: (
        s.crystal_bell(0.0, 740.0, 0.40, 0.28),
        s.crystal_bell(0.072, 987.8, 0.44, 0.32),
        s.harp_pluck(0.072, 1480.0, 0.42, 0.16, 0.95),
    ), wet=0.18, wet_dec=0.38, drive=1.06)

    make("quest", 0.98, lambda s: (
        s.whoosh(0.0, 0.22, 500, 2200, 0.24, peak_pos=0.4, q=1.4),
        [s.harp_pluck(0.03 + i * 0.078, f, 0.82, 0.30, 0.94) for i, f in enumerate((392.0, 587.3, 784.0, 880.0))],
        s.crystal_bell(0.26, 1174.7, 0.68, 0.24),
    ), wet=0.22, wet_dec=0.52, drive=1.08)

    make("reward", 1.38, lambda s: (
        [s.harp_pluck(i * 0.076, f, 1.05, 0.30, 0.95) for i, f in enumerate((523.3, 659.3, 784.0, 987.8, 1046.5))],
        [s.crystal_bell(0.06 + i * 0.082, f, 0.92, 0.22) for i, f in enumerate((1046.5, 1318.5, 1568.0, 2093.0))],
        s.sparkle_burst(0.22, 14, 0.68, 2400, 6200, 0.12),
    ), wet=0.28, wet_dec=0.65, drive=1.08)

    make("discovery", 1.42, lambda s: (
        s.whoosh(0.0, 0.65, 420, 2600, 0.32, peak_pos=0.45, q=1.3),
        [s.harp_pluck(0.04 + i * 0.095, f, 1.15, 0.28, 0.95) for i, f in enumerate((293.7, 440.0, 659.3, 740.0, 880.0))],
        [s.crystal_bell(0.18 + i * 0.11, f, 1.05, 0.22) for i, f in enumerate((880.0, 1174.7, 1480.0))],
        s.sparkle_burst(0.25, 10, 0.68, 2000, 5600, 0.10),
    ), wet=0.30, wet_dec=0.72, drive=1.08)

    make("chest", 0.92, lambda s: (
        s.wood_tap(0.0, 240.0, 0.14, 0.62),
        s.steel_ring(0.05, 1480.0, 0.35, 0.22, bright=1.3),
        [s.crystal_bell(0.09 + i * 0.055, f, 0.62, 0.26) for i, f in enumerate((1318.5, 1760.0, 2217.5, 2637.0))],
        s.sparkle_burst(0.12, 16, 0.48, 2800, 7400, 0.14),
    ), wet=0.22, wet_dec=0.48, drive=1.10)

    make("level", 1.72, lambda s: (
        s.sine_sweep(0.18, 1.35, 146.8, 146.8, 0.26, 0.08, 1.5, fm_amt=0.4, fm_ratio=2.0),
        [s.harp_pluck(i * 0.058, f, 1.25, 0.28, 0.96) for i, f in enumerate((293.7, 370.0, 440.0, 587.3, 740.0, 880.0, 1174.7, 1480.0))],
        [s.crystal_bell(0.24 + i * 0.068, f, 1.20, 0.24) for i, f in enumerate((740.0, 1174.7, 1480.0, 1760.0, 2349.3))],
        s.sparkle_burst(0.32, 18, 0.85, 2200, 6800, 0.12),
    ), wet=0.32, wet_dec=0.78, drive=1.08)

    # ==================== AMBIENTE / FOLEY ====================
    make("grass", 0.16, lambda s: (
        s.whoosh(0.0, 0.13, 680, 2400, 0.58, peak_pos=0.32, q=1.1),
        s.crackle(0.005, 0.11, 65, (1800, 6200), 0.34),
    ), wet=0.0, drive=1.08)

    make("stone", 0.22, lambda s: (
        s.wood_tap(0.0, 320.0, 0.09, 0.65),
        s.crackle(0.004, 0.10, 40, (2200, 7200), 0.32),
        s.wood_tap(0.032, 490.0, 0.06, 0.28),
    ), wet=0.06, wet_dec=0.14, drive=1.12)

    make("wood", 0.16, lambda s: (
        s.wood_tap(0.0, 215.0, 0.13, 0.72),
        s.wood_tap(0.02, 345.0, 0.09, 0.36),
    ), wet=0.05, wet_dec=0.12, drive=1.10)

    make("sand", 0.23, lambda s: (
        s.whoosh(0.0, 0.19, 1600, 420, 0.62, peak_pos=0.35, q=1.0),
        s.crackle(0.01, 0.17, 90, (2400, 8200), 0.45),
    ), wet=0.0, drive=1.08)

    make("forge", 0.68, lambda s: (
        s.sub_punch(0.0, 240, 75, 0.14, 0.62),
        s.steel_ring(0.002, 820, 0.64, 0.65, bright=1.35),
        s.crystal_bell(0.008, 1640.0, 0.52, 0.22),
    ), wet=0.16, wet_dec=0.40, drive=1.18)

    make("bird", 0.46, lambda s: (
        s.sine_sweep(0.0, 0.14, 2150, 3280, 0.34, 0.018, 1.5, fm_amt=0.35, fm_ratio=2.0),
        s.sine_sweep(0.16, 0.12, 3150, 2280, 0.28, 0.014, 1.6, fm_amt=0.25, fm_ratio=2.0),
        s.sine_sweep(0.29, 0.14, 2400, 3550, 0.26, 0.016, 1.7, fm_amt=0.3, fm_ratio=2.0),
    ), wet=0.22, wet_dec=0.40, drive=1.04)

    make("drop", 0.48, lambda s: (
        s.sine_sweep(0.0, 0.11, 580, 1890, 0.52, 0.003, 1.6, curve=1.4),
        s.crystal_bell(0.035, 1320.0, 0.36, 0.18),
    ), wet=0.32, wet_dec=0.44, drive=1.05)

    make("leaves", 1.38, lambda s: (
        s.whoosh(0.0, 1.32, 720, 2400, 0.48, peak_pos=0.45, q=0.9),
        s.crackle(0.08, 1.15, 42, (2800, 8800), 0.30),
    ), wet=0.12, wet_dec=0.35, drive=1.04)

    make("stream", 1.85, lambda s: (
        s.whoosh(0.0, 1.80, 650, 1750, 0.52, peak_pos=0.5, q=0.85),
        s.whoosh(0.15, 1.60, 2400, 620, 0.44, peak_pos=0.48, q=0.95),
        s.crackle(0.10, 1.60, 38, (1800, 6800), 0.32),
    ), wet=0.14, wet_dec=0.40, drive=1.04)

    make("cinder", 1.48, lambda s: (
        s.fire_roar(0.0, 1.42, 0.56, 110, 680),
        s.crackle(0.05, 1.32, 32, (2400, 8600), 0.42),
    ), wet=0.08, wet_dec=0.25, drive=1.10)

    return sounds


def write_wav_int16(path, data):
    pcm = np.clip(np.round(data * 32767.0), -32768, 32767).astype("<i2")
    n_bytes = pcm.nbytes
    with open(path, "wb") as f:
        f.write(b"RIFF")
        f.write((n_bytes + 36).to_bytes(4, "little"))
        f.write(b"WAVEfmt ")
        f.write((16).to_bytes(4, "little"))
        f.write((1).to_bytes(2, "little"))
        f.write((1).to_bytes(2, "little"))
        f.write((SR).to_bytes(4, "little"))
        f.write((SR * 2).to_bytes(4, "little"))
        f.write((2).to_bytes(2, "little"))
        f.write((16).to_bytes(2, "little"))
        f.write(b"data")
        f.write(n_bytes.to_bytes(4, "little"))
        f.write(pcm.tobytes())


def main():
    ensure_dirs()
    sounds = build_all()
    total_bytes = 0
    for key, arr in sounds.items():
        wav_path = os.path.join(TMP_DIR, f"{key}.wav")
        ogg_path = os.path.join(OUT_DIR, f"{key}.ogg")
        write_wav_int16(wav_path, arr)
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", wav_path, "-c:a", "libvorbis", "-q:a", "6", ogg_path],
            check=True,
        )
        total_bytes += os.path.getsize(ogg_path)
    # Clean temp wavs
    for f in os.listdir(TMP_DIR):
        os.remove(os.path.join(TMP_DIR, f))
    os.rmdir(TMP_DIR)
    print(f"OK: {len(sounds)} Anime RPG SFXs gerados em {OUT_DIR} ({total_bytes / 1024:.1f} KB total)")


if __name__ == "__main__":
    main()
