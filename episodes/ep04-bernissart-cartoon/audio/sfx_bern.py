# Extra procedural effects for the Bernissart short (numpy/scipy only), on the generic kit in sfx_gen.py / dsp.py:
# pick on clay, gold chime, cable rattle, fool's-gold blip, telegraph key, crumbs, plaster slap, hooves, wagon, glue, bone crack,
# chunk thud, knife scrape, crystals, bottle / ice / glass, glass case, bomb, steps, rope, drips and the four place beds.
import numpy as np
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, widen, place,
                 make_ir, convolve_st)
import sfx_gen as G
import instruments as I


# ---------------------------------------------------------------- impacts
def stone_thud(r, size=1.0, dur=0.7):
    t = tt(dur)
    f = 62 / size ** 0.5
    th = np.exp(-t / (0.12 * size ** 0.5)) * np.sin(phase(f * (1 + 0.5 * np.exp(-t / 0.02)))) * 2.0
    kn = modal(dur, [(r.uniform(150, 230) / size ** 0.3, 0.8, 0.05), (r.uniform(400, 700), 0.5, 0.03), (r.uniform(1100, 1900), 0.25, 0.012)], r)
    nz = bp(r.standard_normal(len(t)), 200, 3500, 1) * np.exp(-t / 0.01) * 0.9
    return fades(th + kn + nz, 0.0005, 0.15)


def pick_hit(r, big=1.0):
    """steel pick into hard clay: dull thud + a short steel tick + clay crumble"""
    d = 0.5
    t = tt(d)
    th = np.exp(-t / 0.05) * np.sin(phase(95 * (1 + 0.5 * np.exp(-t / 0.015)))) * 1.4
    tick = modal(d, [(r.uniform(2200, 3200), 0.5, 0.012), (r.uniform(4500, 6000), 0.3, 0.006)], r) * 0.5
    clay = bp(r.standard_normal(len(t)), 150, 1800, 1) * np.exp(-t / 0.02) * 0.8
    return fades((th + tick + clay) * big, 0.0005, 0.1)


def drip(r, f0=None, big=1.0):
    d = 0.3 + 0.3 * (big > 1)
    t = tt(d)
    f0 = f0 or r.uniform(850, 1500)
    ta = r.uniform(0.022, 0.04) * big
    y = np.exp(-t / ta) * np.sin(phase(f0 * (1 + 7 * t))) * (1 - np.exp(-t / 0.0008))
    y += 0.12 * np.exp(-t / 0.008) * hp(r.standard_normal(len(t)), 2500)
    y += 0.4 * np.exp(-t / ta) * np.sin(phase(2.9 * f0 * (1 + 7 * t)))
    return fades(y, 0.0005, 0.08)


def poof(r):
    d = 0.45
    t = tt(d)
    y = bp(colored(len(t), r, 0.5), 200, 1800, 1) * (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.09) * 2.0
    y += np.exp(-t / 0.05) * np.sin(phase(110 * (1 + 0.3 * np.exp(-t / 0.03)))) * 0.7
    return fades(y, 0.001, 0.1)


def soil_grains(dur, r, dens=120.0, env=None):
    n = ns(dur)
    y = np.zeros(n)
    tm = 0.0
    while tm < dur:
        k = ns(tm)
        a = 1.0 if env is None else env[min(k, n - 1)]
        L = ns(0.02)
        g = bp(r.standard_normal(L), r.uniform(500, 2500), r.uniform(3000, 6000), 1) * np.exp(-np.arange(L) / SR / r.uniform(0.003, 0.009))
        if k + L <= n:
            y[k:k + L] += g * a * r.uniform(0.2, 1.0)
        tm += r.exponential(1.0 / dens)
    return y


def trickle(dur, r, dens=70.0):
    """crumbs falling: sparse grains with a little bone tick on top, fading out"""
    n = ns(dur)
    env = np.interp(np.arange(n) / SR, [0, 0.1 * dur, dur], [0.2, 1, 0.0])
    return fades(soil_grains(dur, r, dens, env), 0.01, 0.1)


def slap(r):
    """wet plaster-soaked sacking slapped onto a bone block"""
    d = 0.3
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 300, 2800, 1) * np.exp(-t / 0.02) * 1.1
    y += np.exp(-t / 0.05) * np.sin(phase(130 * (1 + 0.4 * np.exp(-t / 0.02)))) * 0.9
    y += lp(colored(len(t), r, 1.0), 500, 1) * np.exp(-t / 0.09) * 0.4
    return fades(y, 0.0005, 0.08)


def crate_thump(r, size=1.0):
    d = 0.45
    t = tt(d)
    y = modal(d, [(r.uniform(170, 230), 0.9, 0.05), (r.uniform(380, 520), 0.6, 0.035), (r.uniform(900, 1400), 0.3, 0.015)], r)
    y += np.exp(-t / 0.05) * np.sin(phase(80 * (1 + 0.4 * np.exp(-t / 0.02)))) * 1.1 * size
    y += bp(r.standard_normal(len(t)), 300, 3000, 1) * np.exp(-t / 0.008) * 0.6
    return fades(y, 0.0005, 0.1)


def step(r, hard=1.0, wood=False):
    """one footfall on stone (hall) or wooden stairs"""
    d = 0.3
    t = tt(d)
    y = np.exp(-t / 0.03) * np.sin(phase(r.uniform(90, 130) * (1 + 0.2 * np.exp(-t / 0.01)))) * 0.9
    y += bp(r.standard_normal(len(t)), 600 if wood else 1200, 4000, 1) * np.exp(-t / 0.006) * 0.9
    if wood:
        y += modal(d, [(r.uniform(260, 340), 0.5, 0.05)], r)
    return fades(y * hard, 0.0004, 0.08)


# ---------------------------------------------------------------- gold and pyrite
def chime(r, notes=(88, 93, 97), gap=0.06, vel=0.5):
    d = 1.8
    y = np.zeros(ns(d + gap * len(notes)))
    for k, m in enumerate(notes):
        g = I.glock(I.m2f(m), vel * (0.8 + 0.2 * k / max(1, len(notes) - 1)), r, 1.5)
        i = ns(gap * k)
        y[i:i + len(g)] += g[: len(y) - i]
    return y


def pyrite_blip(r):
    """the shine deflates: a bright blip sliding down into a flat sad 'wob', with a dull plop"""
    d = 0.7
    t = tt(d)
    f = 1500 * np.exp(-t / 0.16) + 160 + 25 * np.sin(TAU * 6 * t)
    y = np.sin(phase(f)) + 0.3 * np.sin(phase(2 * f))
    y *= (1 - np.exp(-t / 0.003)) * np.exp(-t / 0.22)
    y += np.exp(-t / 0.04) * np.sin(phase(110 * (1 + 0.3 * np.exp(-t / 0.02)))) * 0.6
    return fades(y, 0.0005, 0.12)


def cable_rattle(dur, r):
    """shaft cage: clanking cable that quickens, with the wind of the drop"""
    env = np.interp(np.arange(ns(dur)) / SR, [0, 0.35 * dur, 0.85 * dur, dur], [0.2, 1.0, 0.8, 0.0])
    return G.rattle(dur, r, 55, env, heavy=True)


def tele_click(r, big=1.0):
    """telegraph sounder: key down 'clack' then key up 'tick'"""
    d = 0.2
    y = np.zeros(ns(d))
    for tm, g, f in ((0.0, 1.0, 1700), (0.045, 0.6, 2600)):
        k = modal(0.1, [(f * r.uniform(0.95, 1.05), 1.0, 0.008), (f * 2.1, 0.4, 0.005), (700, 0.7, 0.012)], r)
        k += hp(r.standard_normal(ns(0.1)), 2000) * np.exp(-tt(0.1) / 0.0015) * 0.8
        i = ns(tm)
        y[i:i + len(k)] += k[: len(y) - i] * g * big
    return fades(y, 0.0002, 0.05)


# ---------------------------------------------------------------- horses and wagons
def hoof(r, hard=1.0):
    d = 0.25
    t = tt(d)
    y = modal(d, [(r.uniform(420, 520), 1.0, 0.03), (r.uniform(850, 1000), 0.5, 0.02), (1500, 0.2, 0.01)], r)
    y += hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.004) * 0.7
    y += np.exp(-t / 0.04) * np.sin(phase(75 * (1 + 0.3 * np.exp(-t / 0.02)))) * 0.8
    return fades(y * hard, 0.0004, 0.08)


def wagon_roll(dur, r):
    """iron-rimmed wheels on a gravelled road: rumble pulsing with the spokes + loose-board rattle"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.2), 400, 2) * (0.6 + 0.4 * np.sin(TAU * 5.83 * t)) * 1.2
    y += soil_grains(dur, r, 260) * 0.25
    y += G.creak(dur, r, 6, 11, G.WOOD, [(0, 0), (0.3, 0.8), (0.8, 0.9), (1, 0.0)], rough=0.3, noise=0.03, scale=0.8) * 0.5
    return fades(y, 0.15, 0.2)


def snort(r):
    d = 0.5
    t = tt(d)
    return fades(bp(colored(len(t), r, 0.4), 250, 1600, 1) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5, 0.05, 0.1)


def caw(r):
    """one crow call: 2-3 harsh pulses on a falling pitch"""
    n_c = int(r.integers(2, 4))
    d = 0.3 * n_c + 0.1
    y = np.zeros(ns(d))
    for k in range(n_c):
        L = ns(0.24)
        t = np.arange(L) / SR
        f = r.uniform(480, 640) * (1 - 0.25 * t / 0.24)
        ph = phase(f)
        s = sum(np.sin(h * ph + h) / h ** 0.8 for h in range(1, 12)) * (0.7 + 0.3 * np.sin(TAU * 70 * t))
        s = bp(s, 500, 3200, 1) * np.sin(np.pi * t / 0.24) ** 0.6
        i = ns(0.3 * k)
        y[i:i + L] += s
    return fades(y, 0.01, 0.05)


# ---------------------------------------------------------------- hall: bone, glue, scraping, crystals, glass
def bone_crack(r):
    """a long hairline crack running through dry bone: wood_crack + dry ticking"""
    y = G.wood_crack(r)[: ns(0.9)] * 0.6
    n = len(y)
    for k in range(8):
        c = modal(0.05, [(r.uniform(1800, 4500), 1, 0.004)], r) + hp(r.standard_normal(ns(0.05)), 2500) * np.exp(-tt(0.05) / 0.002)
        i = ns(0.02 + 0.045 * k)
        y[i:i + len(c)] += c[: n - i] * r.uniform(0.2, 0.6)
    return fades(y, 0.0004, 0.15)


def chunk_thud(r, size=1.0):
    """heavy bone chunk breaking away and thudding down, with clatter"""
    y = stone_thud(r, 2.0 * size, 0.8) + 0.6 * G.wood_crack(r)[: ns(0.8)]
    for k in range(5):
        c = modal(0.12, [(r.uniform(900, 2600), 0.7, 0.01), (r.uniform(3000, 6000), 0.3, 0.005)], r)
        i = ns(0.12 + 0.05 * k * (1 + 0.3 * k))
        y[i:i + len(c)] += c[: len(y) - i] * r.uniform(0.2, 0.5) * (1 - k / 6)
    return y


def scrape(r, dur=0.24):
    """knife stroke along a bone: gritty swell with a squeak of grains"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * t / dur) ** 1.3
    y = bp(r.standard_normal(n), 1800, 7000, 1) * env * 0.8
    y += soil_grains(dur, r, 400, env) * 0.5
    return fades(y, 0.005, 0.03)


def crystal_sparkle(r, n_notes=5):
    y = np.zeros(ns(2.0))
    for k in range(n_notes):
        g = I.glock(I.m2f(int(r.choice([100, 103, 105, 108, 112, 115]))), r.uniform(0.3, 0.5), r, 1.4)
        i = ns(0.045 * k + r.uniform(0, 0.02))
        y[i:i + len(g)] += g[: len(y) - i] * r.uniform(0.5, 1.0)
    return y


def bottle_clink(r):
    d = 0.6
    y = modal(d, [(2900, 1, 0.15), (4700, 0.6, 0.1), (7100, 0.3, 0.06), (1300, 0.4, 0.08)], r)
    y += hp(r.standard_normal(ns(d)), 3000) * np.exp(-tt(d) / 0.0015) * 0.7
    return fades(y, 0.0003, 0.2)


def freeze_crackle(dur, r):
    """water freezing: tiny ice ticks that thicken, plus a thin glassy ring"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    tm = 0.03
    while tm < dur:
        k = ns(tm)
        c = modal(0.04, [(r.uniform(3000, 7000), 1, 0.003)], r) + hp(r.standard_normal(ns(0.04)), 3500) * np.exp(-tt(0.04) / 0.0015)
        y[k:k + len(c)] += c[: n - k] * r.uniform(0.2, 1.0) * (t[min(k, n - 1)] / dur + 0.2)
        tm += r.exponential(1.0 / (6 + 45 * (tm / dur) ** 2))
    y += np.sin(phase(2400 + 600 * t / dur)) * 0.04 * (t / dur)
    return fades(y, 0.01, 0.12)


def glass_crack(r):
    """a bottle splitting: sharp crack, ringing glass, tinkling shards"""
    d = 1.2
    y = hp(r.standard_normal(ns(d)), 1800) * np.exp(-tt(d) / 0.004) * 1.2
    y += modal(d, [(3100, 1, 0.12), (5200, 0.7, 0.09), (7800, 0.4, 0.05), (1900, 0.5, 0.1)], r)
    y += np.exp(-tt(d) / 0.05) * np.sin(phase(150 * (1 + 0.3 * np.exp(-tt(d) / 0.02)))) * 0.8
    for k in range(7):
        c = bottle_clink(r)[: ns(0.25)] * r.uniform(0.15, 0.4)
        i = ns(0.08 + 0.06 * k + r.uniform(0, 0.03))
        y[i:i + len(c)] += c[: len(y) - i]
    return fades(y, 0.0003, 0.25)


def crystal_creak(dur, r):
    """crystals growing in the bone: glassy squeaks and ticks, tension building"""
    c = G.creak(dur, r, 14, 40, G.SMALLMETAL, [(0, 0), (0.6, 0.7), (1, 1.0)], rough=0.3, noise=0.03, scale=0.7)
    return fades(c + 0.6 * freeze_crackle(dur, r), 0.01, 0.05)


def crystal_crack(r):
    """the bone pushed apart: a dry crack with a glassy shatter"""
    return bone_crack(r) * 0.8 + 0.7 * glass_crack(r)[: ns(0.9)] * np.exp(-tt(0.9) / 0.4)


def glass_slide(r, dur=0.95):
    """a glass case lowered over a mount: friction hiss, squeaky guide rails, a final seat 'tock'"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.interp(t, [0, 0.1, 0.7, 0.8, dur], [0, 0.8, 1.0, 0.2, 0.0])
    y = bp(colored(n, r, 0.5), 900, 3500, 1) * env * 0.5
    y += G.creak(dur, r, 20, 45, G.SMALLMETAL, [(0, 0), (0.2, 0.6), (0.8, 0.8), (1, 0)], scale=0.5, noise=0.02) * 0.5
    tock = modal(0.5, [(r.uniform(190, 240), 1, 0.06), (3100, 0.5, 0.15), (5200, 0.3, 0.1)], r) + np.exp(-tt(0.5) / 0.04) * np.sin(phase(90 * np.ones(ns(0.5)))) * 0.8
    k = ns(0.8)
    y[k:] += tock[: n - k] * 1.2
    return fades(y, 0.01, 0.1)


def rope_creak(dur, r):
    c = G.creak(dur, r, 14, 30, G.TIMBER, [(0, 0), (0.3, 0.8), (0.8, 0.9), (1, 0)], rough=0.25, noise=0.05, scale=0.9)
    c += 0.5 * hp(G.creak(dur, r, 20, 45, G.SMALLMETAL, scale=0.5), 800)[: len(c)]
    return fades(c, 0.02, 0.1)


def slosh(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    env = 0.5 + 0.5 * np.sin(TAU * 0.9 * t + 1.0)
    y = lp(colored(n, r, 0.8), 1800, 2) * env ** 2 * 0.9
    y += G.bubbles(dur, r, 14, 250, 1400, (0.01, 0.04), env) * 0.7
    return fades(y, 0.1, 0.25)


def bomb_thud(r):
    """a bomb far above: deep boom and shudder, then falling dust and a rubble patter"""
    d = 2.6
    t = tt(d)
    y = np.exp(-t / 0.35) * np.sin(phase(42 * (1 + 0.5 * np.exp(-t / 0.05)))) * 3.0
    y += lp(colored(len(t), r, 1.6), 140, 2) * np.exp(-t / 0.7) * 1.8
    y += bp(r.standard_normal(len(t)), 150, 2500, 1) * np.exp(-t / 0.015) * 0.9
    y += soil_grains(d, r, 140, np.exp(-np.maximum(t - 0.25, 0) / 0.7) * (t > 0.2)) * 0.5
    return fades(y, 0.0005, 0.5)


def dust_patter(dur, r):
    n = ns(dur)
    env = np.interp(np.arange(n) / SR, [0, 0.1, dur], [0.3, 1.0, 0.0]) ** 1.3
    return fades(soil_grains(dur, r, 90, env) + 0.3 * lp(colored(n, r, 1.0), 900, 1) * env * 0.3, 0.01, 0.2)


# ---------------------------------------------------------------- beds (stereo)
def _breeze_bed(dur, r, level, gust, bright):
    return G.breeze(dur, r, level, gust, bright)


def mine_bed(dur, seed):
    r = rng(seed)
    n = ns(dur)
    x = st(lp(colored(n, r, 1.8), 110, 2) * (0.7 + 0.3 * smooth_noise(n, r, 0.2)) * 1.6)
    x += widen(lp(colored(n, r, 0.6), 700, 1) * 0.12, r, 14, 1.0)             # cavern air
    x += widen(hp(r.standard_normal(n), 5200) * 0.012 * (0.7 + 0.3 * smooth_noise(n, r, 1.0)), r, 9, 1.0)   # lamp hiss
    k = 0.5
    while k < dur - 0.5:                                                    # distant drips and a faint timber creak
        place(x, pan(drip(r) * r.uniform(0.2, 0.5), r.uniform(-0.8, 0.8)), k)
        k += r.exponential(1 / 0.45)
    k = r.uniform(1.0, 2.5)
    while k < dur - 1.5:
        c = G.creak(r.uniform(0.7, 1.4), r, 40, 80, G.TIMBER, [(0, 0), (0.4, 0.8), (1, 0)], rough=0.3, noise=0.03, scale=0.7)
        place(x, pan(c * 0.12, r.uniform(-0.7, 0.7)), k)
        k += r.uniform(3.0, 6.0)
    return fades(x, 0.2, 0.3)


def yard_bed(dur, seed):
    r = rng(seed)
    n = ns(dur)
    t = np.arange(n) / SR
    x = np.asarray(G.breeze(dur, r, 1.25, 0.3, 1100), float)                  # March wind, brisk
    chug = (np.sin(TAU * 2.3 * t) > 0.55).astype(float)
    mach = lp(chug * lp(r.standard_normal(n), 500, 2) * 4, 300, 2) * 0.25 + bp(colored(n, r, 0.5), 150, 700, 1) * 0.12 * (0.6 + 0.4 * np.sin(TAU * 1.1 * t))
    x += pan(mach, 0.5)                                                   # pit machinery + winding wheel, to the right
    k = r.uniform(0.3, 1.2)
    while k < dur - 1.0:
        place(x, pan(caw(r) * r.uniform(0.07, 0.14), r.uniform(-0.9, 0.9)), k)
        k += r.uniform(1.6, 4.0)
    k = r.uniform(0.5, 2.0)
    while k < dur - 1.0:
        place(x, pan((hoof(r, 0.4) if r.uniform() < 0.7 else snort(r) * 0.3) * 0.15, -0.5), k)
        k += r.uniform(0.7, 2.2)
    return fades(x, 0.2, 0.3)


def hall_bed(dur, seed):
    r = rng(seed)
    n = ns(dur)
    x = widen(lp(colored(n, r, 1.0), 450, 2) * (0.7 + 0.3 * smooth_noise(n, r, 0.15)) * 0.7, r, 18, 1.0)   # room air
    x += widen(hp(colored(n, r, 0.3), 3000) * 0.01, r, 12, 1.0)
    ir = make_ir(2.3, 91, pre=0.02, hf=1.5)
    foot = np.zeros(n)
    k = r.uniform(0.5, 1.5)
    while k < dur - 0.5:                                                    # far-off footsteps, echoing
        for j in range(int(r.integers(2, 6))):
            i = ns(k + j * 0.55)
            s = step(r, r.uniform(0.3, 0.7))
            if i + len(s) < n:
                foot[i:i + len(s)] += lp(s, 3500, 1)
        k += r.uniform(4.0, 8.0)
    x += 0.7 * convolve_st(foot, ir)
    return fades(x, 0.2, 0.3)


def cellar_bed(dur, seed):
    r = rng(seed)
    n = ns(dur)
    x = st(lp(colored(n, r, 1.6), 160, 2) * (0.7 + 0.3 * smooth_noise(n, r, 0.25)) * 1.0)
    x += widen(lp(colored(n, r, 0.8), 600, 1) * 0.08, r, 10, 1.0)
    k = 0.6
    while k < dur - 0.5:                                                    # close damp drips
        place(x, pan(drip(r) * r.uniform(0.4, 0.9), r.uniform(-0.5, 0.5)), k)
        k += r.exponential(1 / 0.7)
    k = r.uniform(2.0, 3.5)
    while k < dur - 1.0:                                                    # muffled distant thuds (1940)
        th = lp(stone_thud(r, 2.5, 0.8), 180, 2) * 0.5
        place(x, pan(th, 0.0), k)
        k += r.uniform(3.5, 7.0)
    return fades(x, 0.2, 0.3)


def freezer_hum(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 100 * t) + 0.4 * np.sin(TAU * 200 * t)) * 0.2 + hp(lp(r.standard_normal(n), 2500, 1), 800) * 0.04
    return fades(y, 0.3, 0.4)
