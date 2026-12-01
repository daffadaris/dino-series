# Original dry, light "museum mystery" score for "The Dinosaurs That Came With Fool's Gold", composed and synthesized here
# (numpy/scipy only, same instrument approach as the earlier shorts). D minor / Dorian colours in 4/4 at 90 bpm: beat = 2/3 s =
# 20 frames, eighth = 10 frames, bar = 80 frames. Pizzicato strings, a soft glockenspiel for the gold, low clarinet / bassoon-like
# reeds, soft timpani for the hits, a slow woodblock tick through the whole piece. Tense from the crumble (frame 886) through the
# crystals (1325), lighter for "Luckily", then a gentle wry ending. No borrowed melodies.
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
SECTIONS = [
    ("hook", 0.0, FL), ("museum", FL, 175 / 30), ("descent", 175 / 30, 349 / 30), ("pyrite", 349 / 30, 402 / 30),
    ("telegraph", 402 / 30, 547 / 30), ("work", 547 / 30, 790 / 30), ("visitors", 790 / 30, EV["crack"] / 30),
    ("crumble", EV["crack"] / 30, 954 / 30), ("luckily", 954 / 30, 1032 / 30), ("inside", 1032 / 30, 1194 / 30),
    ("damp", 1194 / 30, 1325 / 30), ("swings", 1325 / 30, 1412 / 30), ("fix", 1412 / 30, 1579 / 30),
    ("crates", 1579 / 30, 1640 / 30), ("cellar", 1640 / 30, 1750 / 30), ("wry", 1750 / 30, T.DUR),
]
SPARSE = set()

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
    cr, dp, ap, bm, gl = EV["crack"] / 30, EV["drop"] / 30, EV["apart"] / 30, EV["bomb"] / 30, EV["glass"][0] / 30

    # ---- the slow tick through the whole piece: faster and louder in the tense stretch, thinning out in the cellar
    k = 0
    while k * BEAT < T.DUR - 0.05:
        t = k * BEAT
        tense = cr <= t < 44.1 and not (954 / 30 <= t < 1032 / 30)
        b.add("tick", tick(0.55 if tense else 0.35, _r()), t, 0.2 if k % 2 else -0.2)
        if tense and k % 2:
            b.add("tick", tick(0.25, _r()), t + E, 0.0)
        k += 1
    cue((0.0, "slow woodblock tick (one per beat, 90 bpm) through the whole short; doubled in the tense stretch 29.5-44.1 s"))

    # ============ HOOK: low clarinet D, sparse pizzicato, glock cascade on the gold, cut + button on the white flash
    walk(b, 0.0, 3.2, ["Dm", "Dm"], 0.5, sparse=True)
    melody(b, "clar", [(0.3, 2.5, 50)], 0.45, "clar", -0.1)
    pad(b, 0.0, 3.5, (38, 45, 50), 0.3)
    g = EV["glitter"] / 30
    melody(b, "glock", [(g + 0.07 * i, 0.2, m) for i, m in enumerate((86, 89, 93, 98))], 0.45, "glock", 0.2)
    melody(b, "glock", [(g + 0.45, 0.2, 98)], 0.3, "glock", -0.2)
    cue((0.0, "hook: low clarinet D, sparse pizzicato in D minor, pad"))
    cue((g, "glitter (frame 97): glockenspiel cascade D-F-A-D up an octave"))
    cut = np.ones(N)
    a, z = ns(FL - 0.04), ns(FL + 0.015)
    cut[a:z] = np.linspace(1, 0, z - a)
    cut[z:] = 0
    for kk in b.tr:
        if kk != "tick":
            b.tr[kk] *= cut[None, :]
    hit(b, FL, [50, 57, 62, 65, 69], 0.7, 38, 98)
    cue((FL, "button chord (D minor add) + glock on the white flash (frame 107), then the band is gone"))

    # ============ MUSEUM: lighter pizzicato, "eleven mounted dinosaurs"
    walk(b, FL + 0.1, 175 / 30, ["F", "Gm"], 0.6)
    melody(b, "glock", [(FL + 0.4, 0.3, 81), (FL + 0.73, 0.3, 84), (FL + 1.07, 0.3, 88), (FL + 1.4, 0.4, 84), (FL + 1.9, 0.4, 86)], 0.3, "glock", 0.2)
    melody(b, "clar", [(FL + 0.4, 1.8, 53)], 0.4, "clar", -0.1)
    cue((FL + 0.1, "museum: light pizzicato F - Gm, little glock tune, low clarinet"))

    # ============ DESCENT: pithead run, shaft fall, bones in the clay
    walk(b, 175 / 30, 218 / 30, ["Dm"], 0.55, arp=(0, 0, 1, 0))
    melody(b, "bsn", [(175 / 30, 1.4, 38)], 0.5, "bsn", -0.1)
    desc = [81, 79, 77, 76, 74, 72, 70, 69, 67, 65, 64, 62, 60, 58, 57]
    melody(b, "pizz", [(218 / 30 + 0.09 * i, 0.1, m) for i, m in enumerate(desc)], 0.45, "pizz", 0.0)
    cue((218 / 30, "shaft descent (frames 218-262): falling pizzicato run A5 down to A3"))
    pad(b, 262 / 30, 3.4, (38, 45, 53), 0.34)
    melody(b, "clar", [(8.9, 0.9, 50), (9.9, 0.8, 53), (10.8, 0.7, 52), (11.45, 0.5, 50)], 0.5, "clar", 0.1)
    melody(b, "bsn", [(9.0, 2.3, 38), (11.4, 0.5, 38)], 0.4, "bsn", -0.1)
    for tm in (9.3, 10.6):
        b.add("bass", I.pluck(F(38 + 12), 0.8, _r(), dur=0.6), tm, -0.1)
    cue((262 / 30, "bones in the clay: pad, low clarinet line D-F-E-D over a bassoon pedal"))

    # ============ PYRITE: glock sparkle, then the deflating bassoon on "fool's gold"
    melody(b, "glock", [(11.7 + 0.1 * i, 0.2, m) for i, m in enumerate((93, 96, 100, 98, 101))], 0.35, "glock", 0.25)
    pd = EV["pyriteDud"] / 30
    melody(b, "glock", [(pd - 0.5, 0.2, 105)], 0.3, "glock", 0.2)
    b.add("bsn", reed(F(62), 0.8, 0.6, _r(), "bsn", fall=6.0), pd, -0.1)
    hit(b, pd, [43, 50, 58], 0.5, 31)
    cue((349 / 30, "pyrite: glock sparkle, then a falling bassoon 'wah' + low pizzicato Gm on 'fool's' (frame 382)"))

    # ============ TELEGRAPH + CRUMBS: tiptoe pizzicato with A7 colour, crumbs fall
    walk(b, 402 / 30, 520 / 30, ["Dm", "A7"], 0.5, sparse=True, arp=(2, 1, 0, 1))
    melody(b, "clar", [(13.7, 1.0, 50), (14.9, 0.9, 49), (16.0, 0.7, 50)], 0.4, "clar", 0.1)
    cue((402 / 30, "telegraph: sparse tiptoe pizzicato Dm - A7, low clarinet; the key taps are the SFX"))
    cr_t = EV["crumbs"] / 30
    melody(b, "pizz", [(cr_t + 0.1 * i, 0.1, m) for i, m in enumerate((88, 86, 84, 81, 77, 74, 69))], 0.4, "pizz", 0.2)
    b.add("timp", I.timpani(F(38), 0.4, _r()), cr_t, -0.1)
    melody(b, "bsn", [(cr_t, 1.8, 38)], 0.45, "bsn", -0.1)
    pad(b, cr_t, 2.0, (38, 45, 49), 0.3)
    cue((cr_t, "crumbs (frame 520): falling pizzicato drip A5 down to A4, soft timpani D, bassoon pedal"))

    # ============ WORK: plaster, wagons, workshop, glue
    walk(b, 547 / 30, 605 / 30, ["F", "C"], 0.6)
    walk(b, 605 / 30, 667 / 30, ["Dm", "Dm"], 0.55, arp=(0, 2, 1, 2))
    melody(b, "clar", [(20.4, 0.6, 62), (21.0, 0.3, 65), (21.4, 0.6, 62), (22.0, 0.3, 60)], 0.4, "clar", 0.1)
    walk(b, 667 / 30, 740 / 30, ["Dm", "Gm", "A7", "Dm"], 0.5, sparse=True)
    melody(b, "glock", [(23.0, 0.3, 86), (23.67, 0.3, 89), (24.33, 0.3, 93)], 0.25, "glock", 0.2)
    walk(b, 740 / 30, 790 / 30, ["Gm", "A7"], 0.6, arp=(0, 1, 2, 1))
    cue((547 / 30, "work: light pizzicato F - C (plaster), plodding Dm with a clarinet tune (wagons), careful sparse Dm - Gm - A7 (workshop), busier Gm - A7 (glue)"))

    # ============ VISITORS + frames: a gentle museum waltz-ish tune, then a foreboding low clarinet
    walk(b, 790 / 30, cr, ["F", "C", "Dm", "Bb"], 0.6)
    vt = [(26.4, 0.5, 81), (26.9, 0.3, 84), (27.25, 0.5, 88), (27.8, 0.3, 86), (28.2, 0.5, 84), (28.7, 0.5, 81)]
    melody(b, "glock", vt, 0.32, "glock", 0.2, tend=cr)
    melody(b, "vibes", [(t, d, m - 12) for t, d, m in vt], 0.3, "vibes", -0.2, tend=cr)
    melody(b, "clar", [(29.1, 0.45, 50)], 0.45, "clar", 0.0)
    cue((790 / 30, "visitors: gentle pizzicato F - C - Dm - Bb with a glock + vibes tune; a low clarinet D warns before the crack"))

    # ============ CRUMBLE: tense, cracks, the chunk falls
    hit(b, cr, [38, 44, 50, 56, 62], 0.8, 38, None, 38)
    for i in range(6):
        t0_ = cr + 0.3 + i * BAR / 2
        if t0_ < 954 / 30:
            b.add("bass", I.pluck(F(38 + 12), 0.8, _r(), dur=0.5), t0_, -0.1)
            b.add("bass", I.pluck(F(39 + 12), 0.7, _r(), dur=0.5), t0_ + BEAT, -0.1)
    for i in range(0, 12):
        t0_ = cr + 0.2 + i * E
        if t0_ < dp - 0.1:
            b.add("pizz", I.pluck(F((62, 68, 65, 68)[i % 4]), 0.45, _r(), dur=0.3, bright=0.5), t0_, 0.2 * (1 if i % 2 else -1))
    pad(b, cr, dp - cr, (38, 44, 50), 0.4, 500)
    hit(b, dp, [38, 44, 50, 56, 62, 68], 0.95, 33, 98, 38)
    pad(b, dp, 954 / 30 - dp, (38, 45, 50), 0.3)
    cue((cr, "crack (frame 886): tritone pizzicato cluster D - Ab + timpani + bassoon; nervous D / Eb bass, tritone ostinato"))
    cue((dp, "CHUNK FALLS (frame 940): cluster D-Ab-D + big timpani + bassoon + glock crash"))

    # ============ LUCKILY: lighter, F major, brisk pizzicato and a clarinet tune
    walk(b, 954 / 30, 1032 / 30, ["F", "C", "Bb", "F"], 0.6, arp=(0, 2, 1, 2))
    melody(b, "clar", [(32.1, 0.5, 65), (32.7, 0.3, 69), (33.1, 0.5, 72), (33.7, 0.3, 69), (34.1, 0.4, 65)], 0.4, "clar", 0.1)
    melody(b, "glock", [(32.4 + 0.667 * i, 0.3, m) for i, m in enumerate((84, 88, 91, 88))], 0.22, "glock", 0.25)
    cue((954 / 30, "luckily: lighter F - C - Bb - F pizzicato, clarinet tune, glock"))

    # ============ INSIDE / FREEZER / SPLIT: tense again; crystals in the bone; the bottle splits
    ins = EV["inside"] / 30
    walk(b, 1032 / 30, ins, ["Dm", "Gm"], 0.5, sparse=True, arp=(2, 1, 0, 1))
    melody(b, "bsn", [(34.5, 1.0, 38)], 0.45, "bsn", -0.1)
    melody(b, "glock", [(ins + 0.06 * i, 0.2, m) for i, m in enumerate((105, 103, 100, 98, 93))], 0.45, "glock", 0.2)
    b.add("timp", I.timpani(F(38), 0.5, _r()), ins, -0.1)
    pad(b, ins, 1093 / 30 - ins, (38, 45, 50, 53), 0.4, 500)
    cue((ins, "inside (frame 1066): glock crystals falling D7 to F6 + timpani D, pad; tense"))
    walk(b, 1093 / 30, 1163 / 30, ["Dm", "A7"], 0.4, sparse=True, bass=False, arp=(2, 0, 1, 0))
    pad(b, 1093 / 30, 3.0, (50, 57, 62), 0.3, 700)
    melody(b, "box", [(38.0 + 0.2 * i, 0.2, m) for i, m in enumerate((96, 100, 103, 105))], 0.3, "box", 0.2)
    cue((1093 / 30, "freezer: cold sparse pizzicato, high pad, music-box shimmer as the water freezes"))
    bc = EV["bottleCrack"] / 30
    melody(b, "bsn", [(bc - 0.9, 0.8, 38)], 0.5, "bsn", -0.1)
    hit(b, bc, [38, 45, 50, 56, 62, 68], 0.95, 33, 105, 38)
    cue((bc, "BOTTLE SPLITS (frame 1182): tritone cluster + timpani + glock + bassoon"))

    # ============ DAMP + CRYSTALS: drip-like pointillism, then a growing ostinato that bursts on 'apart'
    for i, (tm, m) in enumerate([(40.0, 84), (40.4, 79), (40.95, 77), (41.3, 72)]):
        b.add("pizz", I.pluck(F(m), 0.4, _r(), dur=0.3), tm, -0.4 + 0.3 * i)
    melody(b, "bsn", [(39.9, 1.8, 38)], 0.45, "bsn", -0.1)
    pad(b, 1194 / 30, 1.9, (38, 44, 50), 0.35, 500)
    g0, g1 = EV["grow"][0] / 30, EV["grow"][1] / 30
    t = g0 - 0.7
    k = 0
    while t < ap - 0.02:
        b.add("pizz", I.pluck(F((62, 65, 68, 69)[k % 4] + 12 * (k // 8 % 2)), 0.35 + 0.35 * (t - g0 + 0.7) / (ap - g0 + 0.7), _r(), dur=0.25, bright=0.6), t, 0.25 * (1 if k % 2 else -1))
        t += max(0.07, 0.19 - 0.006 * k)
        k += 1
    pad(b, g0 - 0.7, ap - g0 + 0.7, (38, 44, 50, 56), 0.5, 800)
    hit(b, ap, [38, 44, 50, 56, 62, 68], 0.95, 33, 105, 38)
    pad(b, ap, 44.17 - ap + 0.6, (38, 45, 50), 0.35, 500)
    cue((1194 / 30, "damp: pointillist pizzicato drips over a bassoon drone"))
    cue((g0 - 0.7, "crystals: a quickening, rising pizzicato ostinato over a swelling pad"))
    cue((ap, "BONE PUSHED APART (frame 1311): cluster + timpani + glock + bassoon; the ostinato stops dead"))

    # ============ SWINGS: uneasy wobble, easing
    walk(b, 1325 / 30, 1412 / 30, ["Dm", "Gm"], 0.45, sparse=True)
    melody(b, "clar", [(44.5, 0.9, 62), (45.5, 0.9, 61), (46.4, 0.8, 62)], 0.4, "clar", 0.1)
    cue((1325 / 30, "swings: uneasy sparse pizzicato Dm - Gm, a wobbling clarinet D - C#"))

    # ============ FIX: the museum takes the mounts apart, soaks the bones, puts glass over them: calm and purposeful
    walk(b, 1412 / 30, 1579 / 30, ["Bb", "F", "Gm", "C"], 0.55)
    melody(b, "clar", [(47.6, 0.9, 65), (48.7, 0.6, 62), (49.5, 0.9, 65), (50.3, 0.9, 69)], 0.4, "clar", 0.1)
    melody(b, "glock", [(gl + 0.0, 0.3, 88), (gl + 0.4, 0.3, 93), (EV["glass"][1] / 30 + 0.05, 0.4, 100)], 0.3, "glock", 0.2)
    pad(b, gl, 2.0, (41, 48, 53, 57), 0.3, 800)
    cue((1412 / 30, "fix: calm, purposeful pizzicato Bb - F - Gm - C, clarinet tune; glock ding as the glass settles (frame 1548)"))

    # ============ CRATES (1940): a slow marching plod
    walk(b, 1579 / 30, 1640 / 30, ["Dm", "A7"], 0.5, arp=(0, 0, 1, 0))
    melody(b, "bsn", [(52.7 + BEAT * i, 0.4, 38 if i % 2 == 0 else 45) for i in range(3)], 0.45, "bsn", -0.1)
    cue((1579 / 30, "crates: slow plodding pizzicato + bassoon, Dm - A7"))

    # ============ CELLAR: low and tense, the bomb, the drip
    pad(b, 1640 / 30, bm - 1640 / 30, (38, 45, 48), 0.4, 450)
    walk(b, 1640 / 30, bm - 0.05, ["Dm"], 0.4, sparse=True, arp=(0, 2, 1, 2))
    melody(b, "bsn", [(54.9, 1.2, 38), (56.0, 0.4, 38)], 0.5, "bsn", -0.1)
    hit(b, bm, [26, 38, 44, 50], 1.0, 29, None, 26)
    b.add("timp", I.timpani(F(33), 0.9, _r()), bm + 0.02, -0.1)
    pad(b, bm, 1.9, (38, 44), 0.35, 400)
    dr = EV["drip"] / 30
    melody(b, "glock", [(dr, 0.5, 88)], 0.4, "glock", -0.2)
    b.add("pizz", I.pluck(F(50), 0.5, _r(), dur=0.5), dr + 0.5, 0.0)
    cue((1640 / 30, "cellar: low pad, bassoon D, sparse pizzicato; tick thins out"))
    cue((bm, "BOMB (frame 1687): low timpani + cluster D1 - D2 - Ab; pad holds"))
    cue((dr, "drip (frame 1718): a single glock plink E6 and one low pizzicato D answers"))

    # ============ WRY ENDING: bones back upstairs; a gentle tune, Picardy resolution, button on frame 1800
    walk(b, 1750 / 30, 1800 / 30 - 0.3, ["Dm", "Gm", "A7", "A7"], 0.5)
    melody(b, "clar", [(58.6, 0.4, 62), (59.0, 0.4, 65), (59.4, 0.3, 69), (59.7, 0.3, 67), (59.95, 0.3, 66)], 0.4, "clar", 0.1)
    melody(b, "glock", [(58.9 + 0.33 * i, 0.3, m) for i, m in enumerate((81, 84, 88))], 0.2, "glock", 0.25)
    hit(b, 60.0, [38, 45, 50, 54, 57, 62], 0.7, 38, 98, 38)
    cue((1750 / 30, "wry ending: gentle pizzicato Dm - Gm - A7, clarinet tune that lands on F#"))
    cue((60.0, "BUTTON: D major pizzicato chord (the F# turns it major) + timpani + glock + bassoon on frame 1800, faded by the last frame"))
    end = np.ones(N)
    a = ns(T.DUR - 0.08)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for kk in b.tr:
        b.tr[kk] *= end[None, :]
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
