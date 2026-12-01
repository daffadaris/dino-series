# Original light, deadpan cartoon score for "The Spike That Fit the Wound", composed and synthesized here (numpy/scipy only).
# D minor / Dorian march in 4/4 at 90 bpm (beat = 20 frames, bar = 80 frames): pizzicato strings, bassoon, low clarinet, soft timpani,
# glock/vibes for the desk. Sections follow the beats: sneaky stalk, comic stinger at the fern, tension build, hit-stop silence,
# plodding sad-funny limp, curious plucky desk, gentle x-ray, resolve. No borrowed melodies.
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "audio_kit"))
import numpy as np
from dsp import SR, TAU, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp, bp, phase, tt
import instruments as I
import timeline as T

N = ns(T.DUR)
BEAT = 2.0 / 3.0
E = BEAT / 2
BAR = 4 * BEAT
F = I.m2f
FL = T.FLASH
EV = T.EV

# music sections (cue sheet, level automation, per-section voice-vs-bed report); they tile the whole short
f30 = lambda f: f / 30
SECTIONS = [
    ("hook", 0.0, FL), ("wide", FL, f30(173)), ("stalk", f30(173), f30(473)), ("lunge", f30(473), f30(499)), ("fern", f30(499), f30(647)),
    ("tension", f30(647), f30(830)), ("hitstop", f30(830), f30(870)), ("after", f30(870), f30(967)), ("limp", f30(967), f30(1091)),
    ("desk", f30(1091), f30(1345)), ("replay", f30(1345), f30(1431)), ("gentle", f30(1431), f30(1652)), ("resolve", f30(1652), T.DUR),
]
SPARSE = {"hitstop"}

CH = {   # bass root / fifth, pizzicato chord tones
    "Dm": dict(b=(38, 45), c=[62, 65, 69]), "Gm": dict(b=(43, 50), c=[62, 67, 70]), "A7": dict(b=(45, 40), c=[61, 64, 67]),
    "Bb": dict(b=(34, 41), c=[62, 65, 70]), "F": dict(b=(41, 48), c=[65, 69, 72]), "C": dict(b=(36, 43), c=[64, 67, 72]),
    "Am": dict(b=(45, 40), c=[64, 69, 72]), "D": dict(b=(38, 45), c=[62, 66, 69]), "Dm9": dict(b=(38, 45), c=[65, 69, 72]),
}


class Band:
    def __init__(self):
        self.tr, self.send, self.cues = {}, {}, []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, tend=None):
        if tend is not None and t >= tend:
            return
        place(self.track(name, 0.15), pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(4401)


def _r():
    return rng(int(R.integers(1 << 30)))


# ---------------------------------------------------------------- own instruments
def reed(f, d, vel=0.5, r=None, kind="clar", fall=0.0, vib=4.8):
    """low clarinet (odd harmonics, round) or bassoon-like (all harmonics, nasal): soft attack, late vibrato, optional fall in semitones"""
    r = r or rng(0)
    n = ns(d + 0.15)
    t = np.arange(n) / SR
    env = np.clip(t / 0.05, 0, 1) ** 1.2 * np.clip((d + 0.1 - t) / 0.1, 0, 1)
    fm = f * 2 ** (-fall * np.clip(t / max(d, 0.1), 0, 1) ** 2 / 12) * (1 + 0.004 * np.clip((t - 0.15) / 0.2, 0, 1) * np.sin(TAU * vib * t))
    ph = phase(fm)
    y = np.zeros(n)
    for k in range(1, int(min(16, 6000 / f)) + 1):
        a = 1.0 / k if k % 2 else (0.08 / k if kind == "clar" else 0.7 / k)
        y += a * np.sin(k * ph + r.uniform(0, TAU))
    y = lp(y, 1700 if kind == "clar" else 1200, 1) * 0.2
    y += bp(r.standard_normal(n), 600, 3000, 1) * 0.01 * env
    return fades(y * env * vel, 0.002, 0.06)


def tick(vel=0.4, r=None):
    """dry woodblock tick of a museum clock"""
    r = r or rng(0)
    t = tt(0.1)
    y = np.exp(-t / 0.012) * np.sin(TAU * 1900 * t) + 0.4 * np.exp(-t / 0.008) * np.sin(TAU * 2900 * t + 1)
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.002) * 0.5
    return fades(y * vel, 0.0002, 0.03)


# ---------------------------------------------------------------- phrase helpers
def melody(b, name, notes, vel, fn, p=0.0, tend=None, transpose=0):
    for (t, d, m) in notes:
        if tend is not None and t >= tend:
            continue
        d = d if tend is None else min(d, tend - t)
        m += transpose
        if fn == "glock":
            x = I.glock(F(m), vel * R.uniform(0.9, 1.05), _r())
        elif fn == "vibes":
            x = I.vibes(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=max(1.0, d + 0.6), damp=d + 0.3)
        elif fn == "box":
            x = I.musicbox(F(m), vel * R.uniform(0.92, 1.05), _r())
        elif fn == "pizz":
            x = I.pluck(F(m), vel * R.uniform(0.92, 1.05), _r(), dur=0.4, bright=0.6)
        elif fn == "clar":
            x = reed(F(m), d, vel * R.uniform(0.94, 1.04), _r(), "clar")
        elif fn == "bsn":
            x = reed(F(m), d, vel * R.uniform(0.94, 1.04), _r(), "bsn")
        b.add(name, x, t, p, tend=tend)


def walk(b, t0, t1, chords, vel=0.6, sparse=False, arp=(0, 1, 2, 1), bass=True):
    """pizzicato arpeggio on the eighths (every second one if sparse) + bass pizzicato on beats 1 and 3, bar after bar from t0 to t1"""
    t, bi = t0, 0
    while t < t1 - 1e-6:
        c = CH[chords[bi % len(chords)]]
        for k in range(8):
            tk = t + k * E
            if tk >= t1 or (sparse and k % 2):
                continue
            b.add("pizz", I.pluck(F(c["c"][arp[k % len(arp)] % len(c["c"])]), vel * (1.0 if k % 2 == 0 else 0.75) * R.uniform(0.9, 1.05), _r(), dur=0.35, bright=0.55),
                  tk, 0.25 * (1 if k % 2 else -1))
        if bass:
            for k, m in ((0, c["b"][0]), (4, c["b"][1])):
                if t + k * E < t1:
                    b.add("bass", I.pluck(F(m + (12 if m < 40 else 0)), 0.9 * vel, _r(), dur=0.6), t + k * E, -0.1)
        t += BAR
        bi += 1


def hit(b, t, notes, vel=0.8, timp=None, glo=None, bsn=None):
    for k, m in enumerate(notes):
        b.add("pizz", I.pluck(F(m), vel, _r(), dur=0.5, bright=0.7), t + 0.004 * k, (m - 56) / 24)
    if timp:
        b.add("timp", I.timpani(F(timp), vel, _r()), t, -0.1)
    if glo:
        b.add("glock", I.glock(F(glo), 0.55, _r()), t, -0.3)
    if bsn:
        b.add("bsn", reed(F(bsn), 0.5, vel * 0.8, _r(), "bsn"), t, -0.1)


def pad(b, t, d, notes, vel=0.3, warm=600):
    b.add("pad", I.pad([F(m) for m in notes], d, vel, _r(), att=min(0.6, d / 3), rel=min(0.7, d / 3), warm=warm), t)


def build():
    b = Band()
    for name, send in [("pizz", 0.2), ("bass", 0.1), ("glock", 0.24), ("clar", 0.2), ("bsn", 0.14), ("tick", 0.08), ("pad", 0.25),
                       ("timp", 0.18), ("vibes", 0.26), ("box", 0.26)]:
        b.track(name, send)
    cue = b.cues.append
    HIT = EV["hit"] / 30

    k = 0
    while k * BEAT < T.DUR - 0.05:
        t = k * BEAT
        b.add("tick", tick(0.5 if 647 / 30 <= t < HIT else 0.3, _r()), t, 0.2 if k % 2 else -0.2)
        k += 1
    cue((0.0, "slow woodblock tick (one per beat, 90 bpm), louder in the tension build, cut in the hit-stop"))

    # hook: low clarinet, sparse pizzicato
    walk(b, 0.0, FL, ["Dm", "Dm"], 0.5, sparse=True)
    melody(b, "clar", [(0.3, 2.5, 50)], 0.45, "clar", -0.1)
    pad(b, 0.0, 3.2, (38, 45, 50), 0.3)
    cue((0.0, "hook: low clarinet D, sparse D-minor pizzicato; dropped to silence at the white flash (frame 97)"))
    # wide establishing: light, airy
    walk(b, FL, f30(173), ["F", "C"], 0.45, sparse=True)
    melody(b, "vibes", [(FL + 0.3, 0.6, 77), (FL + 0.97, 0.6, 76), (FL + 1.63, 1.0, 72)], 0.4, "vibes", 0.2)
    cue((FL, "wide Jurassic establishing: airy F-C pizzicato, three vibes notes"))

    # sneaky stalk 173-473: staccato pizzicato tiptoe + bassoon pedal; creep (390+) thinner with soft timpani on beats
    st0, st1 = f30(173), f30(473)
    walk(b, st0, st1, ["Dm", "Dm", "Gm", "A7"], 0.42, arp=(0, 2, 1, 2))
    tip = [62, 62, 65, 64, 62, 62, 57, 59]
    t = st0
    while t < st1 - BAR:
        melody(b, "bsn", [(t + i * BEAT, 0.28, m - 24 + (12 if m < 60 else 0)) for i, m in enumerate(tip[:4])], 0.4, "bsn", -0.2, tend=st1)
        melody(b, "pizz", [(t + BAR + i * E, 0.2, m + 12) for i, m in enumerate((57, 59, 60, 59, 57, 55, 57, 0)) if m], 0.3, "pizz", 0.3, tend=st1)
        t += 2 * BAR
    t = f30(390)
    while t < st1:
        b.add("timp", I.timpani(F(38), 0.3, _r()), t, -0.1)
        t += BEAT * 2
    cue((st0, "sneaky stalk (Allosaurus creeping): staccato Dm-Gm-A7 pizzicato, bassoon tiptoe line, soft timpani from the creep (frame 390)"))

    # lunge 473 + comic stinger at the fern 499 + deadpan, second lunge 565
    hit(b, f30(473), [50, 57, 62, 65], 0.9, timp=38)
    melody(b, "bsn", [(f30(499), 0.5, 55)], 0.7, "bsn", -0.1)
    hit(b, f30(499), [62, 59, 55], 0.75, glo=98)
    melody(b, "bsn", [(f30(499) + 0.4, 0.7, 50)], 0.7, "bsn", 0.0)
    walk(b, f30(520), f30(565), ["Dm"], 0.25, sparse=True, bass=False)
    hit(b, f30(565), [50, 57, 62, 65], 0.9, timp=38)
    melody(b, "clar", [(f30(580), 0.9, 57), (f30(580) + 1.0, 0.9, 55)], 0.4, "clar", 0.2, tend=f30(647))
    cue((f30(473), "lunge stab: Dm pizzicato chord + timpani"))
    cue((f30(499), "COMIC STINGER at the fern (frame 499): falling bassoon wah-wah D-A-G-D + glock plink"))
    cue((f30(565), "second lunge stab; deadpan clarinet shrug"))

    # tension build 647-830: rising pizzicato steps, climbing pedal, timpani on every eighth near the end
    t0 = f30(647)
    walk(b, t0, f30(830), ["Dm", "Bb", "A7", "Dm"], 0.5, arp=(0, 1, 2, 1))
    for i in range(int((f30(830) - t0) / E)):
        t = t0 + i * E
        if t < f30(830) - 0.05:
            u = (t - t0) / (f30(830) - t0)
            b.add("pizz", I.pluck(F(50 + int(u * 22) + (i % 2) * 7), 0.25 + 0.5 * u, _r(), dur=0.25, bright=0.5), t, 0.3 * (1 if i % 2 else -1))
            if u > 0.55:
                b.add("timp", I.timpani(F(38 + int(u * 4)), 0.3 + 0.6 * u, _r()), t, -0.1)
    pad(b, t0, f30(830) - t0, (38, 45, 50, 53), 0.3 + 0.2)
    cue((t0, "TENSION BUILD: Dm-Bb-A7 march, rising pizzicato steps, timpani every eighth from ~frame 770"))
    cue((HIT, "HIT-STOP: music cuts dead at the spike (frame 848) and stays silent to frame 870"))

    # after the hit: one sad bassoon fall
    melody(b, "bsn", [(f30(878), 1.4, 57)], 0.5, "bsn", -0.1)
    pad(b, f30(880), f30(967) - f30(880), (38, 45, 53), 0.2)
    cue((f30(870), "aftermath: lone bassoon falling, pad"))

    # limp 967-1091: plodding, uneven (long-short) bassoon steps, sparse pizzicato, sad clarinet
    t = f30(967)
    while t < f30(1091) - 0.3:
        melody(b, "bsn", [(t, 0.35, 38 + 12), (t + BEAT * 1.25, 0.2, 45 + 12)], 0.55, "bsn", -0.1, tend=f30(1091))
        melody(b, "pizz", [(t + BEAT * 0.5, 0.2, 65), (t + BEAT * 2.5, 0.2, 62)], 0.3, "pizz", 0.3, tend=f30(1091))
        t += BEAT * 2
    melody(b, "clar", [(f30(985), 1.3, 62), (f30(985) + 1.4, 1.3, 60), (f30(1040), 1.6, 58)], 0.4, "clar", 0.2, tend=f30(1091))
    cue((f30(967), "limp: plodding long-short bassoon steps, sparse pizzicato, sad clarinet sigh (deadpan)"))

    # desk 1091-1345: curious plucky C-F-Am-Dm, vibes tune, glock sparkle at the glow
    d0, d1 = f30(1091), f30(1345)
    walk(b, d0, d1, ["C", "F", "Am", "Dm"], 0.5, arp=(0, 2, 1, 2))
    t = d0
    tune = [76, 79, 77, 76, 72, 74, 76, 0]
    while t < d1 - BAR:
        melody(b, "vibes", [(t + i * E, 0.3, m) for i, m in enumerate(tune) if m], 0.38, "vibes", 0.2, tend=d1)
        t += 2 * BAR
    melody(b, "glock", [(f30(1325) + 0.07 * i, 0.2, m) for i, m in enumerate((93, 96, 100))], 0.5, "glock", 0.2)
    cue((d0, "desk: curious plucky C-F-Am-Dm pizzicato, vibes tune; glock sparkle on the glow (frame 1325)"))

    # replay 1345-1431: stalk motif again, short timpani answer
    hit(b, f30(1345), [50, 57, 62], 0.7, timp=38)
    walk(b, f30(1352), f30(1431), ["Dm", "A7"], 0.45, sparse=True)
    cue((f30(1345), "replay: match-cut stab, Dm-A7 pizzicato"))

    # gentle x-ray 1431-1652: sustained pads, slow vibes, soft clarinet; fit chime at 1620
    g0, g1 = f30(1431), f30(1652)
    t, i = g0, 0
    prog = [(38, 45, 50, 53), (34, 41, 46, 50), (41, 48, 53, 57), (36, 43, 48, 52)]
    while t < g1 - 0.5:
        pad(b, t, min(2 * BAR, g1 - t), prog[i % 4], 0.3, warm=500)
        melody(b, "vibes", [(t + 0.3, 0.8, prog[i % 4][2] + 24), (t + 1.3, 0.8, prog[i % 4][3] + 24)], 0.3, "vibes", 0.2, tend=g1)
        t += 2 * BAR
        i += 1
    melody(b, "clar", [(f30(1470), 2.0, 62), (f30(1470) + 2.2, 2.0, 65)], 0.35, "clar", -0.2, tend=g1)
    melody(b, "glock", [(f30(1620) + 0.12 * j, 0.3, m) for j, m in enumerate((86, 90, 93))], 0.5, "glock", 0.2)
    cue((g0, "gentle: warm pad progression Dm-Bb-F-C, slow vibes, soft clarinet; glock chime on the fit (1620)"))

    # resolve 1652-end: light major-ish march, bassoon tune, button
    r0 = f30(1652)
    walk(b, r0, T.DUR - 0.8, ["F", "C", "Dm", "A7"], 0.5)
    melody(b, "clar", [(r0 + 0.3, 0.6, 65), (r0 + 0.97, 0.6, 69), (r0 + 1.63, 1.0, 72), (r0 + 2.97, 0.6, 69), (r0 + 3.63, 1.2, 65)], 0.45, "clar", -0.2)
    tb = T.DUR - 0.9
    hit(b, tb, [50, 54, 57, 62], 0.8, timp=38, glo=98, bsn=38)
    cue((r0, "resolve: light F-C-Dm-A7 march, clarinet tune"))
    cue((tb, "BUTTON: D major pizzicato chord + timpani + glock + bassoon, faded by the last frame"))

    # masks: dip at the white flash, dead silence in the hit-stop
    m = np.ones(N)
    a, z = ns(FL - 0.04), ns(FL + 0.12)
    m[a:z] = np.linspace(1, 0, ns(0.04)).tolist() + [0] * (z - a - ns(0.04))
    a, z = ns(HIT - 0.02), ns(f30(870))
    m[a:z] = 0
    e0 = ns(f30(870))
    m[z:z + ns(0.15)] = np.minimum(m[z:z + ns(0.15)], np.linspace(0, 1, ns(0.15)))
    end = np.ones(N)
    a = ns(T.DUR - 0.08)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for kk in b.tr:
        b.tr[kk] *= (m * end)[None, :]
    return b


TARGET = {  # relative balance inside the band (LU, measured on each track's own active span)
    "pizz": -3.0, "bass": -3.5, "glock": -6.0, "clar": -3.0, "bsn": -3.5, "tick": -11.0, "pad": -5.0, "timp": -5.0,
    "vibes": -4.0, "box": -5.0,
}


def render(b, ref=-20.0):
    hall = make_ir(1.4, 7, pre=0.018, hf=1.4)
    room = make_ir(0.8, 8, pre=0.008, hf=1.8, early=[(0.11, 0.5, -0.4), (0.19, 0.35, 0.5)])
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet += b.send[k] * x
    out = dry + 0.7 * convolve_st(wet.mean(0), hall) + 0.5 * convolve_st(wet.mean(0), room)
    out = hp(out, 30, 2)
    return out, levels
