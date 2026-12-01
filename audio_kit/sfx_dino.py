# Reusable synthesized dinosaur / nature / desk effects for the dino series (deterministic: every function takes an rng `r`).
# Mono arrays unless named *_bed (stereo (2, n)). Levels are only relative: sfx.render() normalises each cue.
import numpy as np
from dsp import (SR, TAU, ns, tt, lp, hp, bp, colored, smooth_noise, phase, fades, modal, widen, curve, shape)
import sfx_gen as G


def _env(t, att, tau):
    return (1 - np.exp(-t / att)) * np.exp(-t / tau)


# ---------------------------------------------------------------- feet
def step(r, big=0.0, wet=0.0):
    """heavy footstep: big=1 theropod (deep, long, ground rumble), big=0 stegosaurus thud; wet adds a squelch"""
    dur = 0.9 if big else 0.5
    t = tt(dur)
    f0 = 48 + 30 * (1 - big)
    y = np.sin(phase(f0 * (1 + 0.6 * np.exp(-t / 0.03)))) * np.exp(-t / (0.22 + 0.2 * big)) * 1.6
    y += lp(colored(len(t), r, 1.2), 220 + 100 * (1 - big), 2) * _env(t, 0.004, 0.12 + 0.12 * big) * 1.4
    y += hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.006) * 0.12          # toe-claw / pebble click
    if wet:
        y += wet * G.bubbles(dur, r, 150 * np.exp(-t / 0.15) + 10, 250, 1400, (0.006, 0.02), np.exp(-t / 0.2)) * 0.8
    return fades(y, 0.001, 0.15)


def splash_step(r, big=0.0):
    """foot into the shallows: thud + slap + droplets"""
    dur = 1.0
    t = tt(dur)
    y = step(r, big)[: len(t)] * 0.5 if True else 0
    y = np.pad(y, (0, len(t) - len(y)))
    y += bp(r.standard_normal(len(t)), 300, 6000, 1) * np.exp(-t / 0.05) * (0.9 + 0.5 * big)
    y += G.bubbles(dur, r, 400 * np.exp(-t / 0.25) + 10, 400, 3500, (0.005, 0.02), np.exp(-t / 0.3)) * 0.9
    y += G.bubbles(dur, r, 200 * np.exp(-t / 0.2) + 5, 1800, 5500, (0.003, 0.01), np.exp(-t / 0.2), rise=(8, 25)) * 0.4
    return fades(y, 0.001, 0.2)


def limp_step(r, side=0):
    """small uneven step: light thud + dragged scuff (side=1 the dragging foot)"""
    dur = 0.45
    t = tt(dur)
    y = np.sin(phase(75 * (1 + 0.4 * np.exp(-t / 0.03)))) * np.exp(-t / 0.1) * 1.0
    y += lp(colored(len(t), r, 1.0), 400, 2) * _env(t, 0.003, 0.07)
    if side:
        y += bp(colored(len(t), r, 0.3), 600, 3500, 1) * np.clip((t - 0.06) / 0.05, 0, 1) * np.exp(-(t - 0.06).clip(0) / 0.12) * 0.5
    return fades(y, 0.001, 0.1)


# ---------------------------------------------------------------- plants, jaws
def fern_rustle(dur, r, amt=1.0):
    n = ns(dur)
    t = np.arange(n) / SR
    e = (0.4 + 0.6 * np.abs(smooth_noise(n, r, 9))) ** 2 * np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.15, 0, 1)
    y = bp(colored(n, r, 0.4), 1500, 7000, 1) * e * amt
    y += bp(colored(n, r, 1.0), 300, 1200, 1) * e * 0.3 * amt
    return fades(y, 0.01, 0.1)


def fern_crunch(r):
    """jaws closing on a mouthful of fronds: crackle + wet tear"""
    dur = 0.9
    n = ns(dur)
    t = np.arange(n) / SR
    y = fern_rustle(dur, r, 1.2)[:n] * np.exp(-t / 0.5)
    for k in range(14):
        tc = r.uniform(0, 0.45) ** 1.3
        i = ns(tc)
        c = hp(r.standard_normal(ns(0.02)), 1800) * np.exp(-tt(0.02) / r.uniform(0.002, 0.006)) * r.uniform(0.3, 1.0)
        y[i:i + len(c)] += c[: n - i]
    y += G.bubbles(dur, r, 60, 300, 1500, (0.005, 0.02), np.exp(-t / 0.2)) * 0.3
    return fades(y, 0.002, 0.2)


def jaw_snap(r):
    """big jaws clapping shut: dry clack + body thump + teeth tick"""
    t = tt(0.5)
    y = bp(r.standard_normal(len(t)), 700, 5500, 1) * np.exp(-t / 0.014) * 1.5
    y += modal(0.5, [(310, 1.0, 0.05), (640, 0.7, 0.03), (1450, 0.5, 0.02), (2900, 0.3, 0.012)], r)
    y += np.sin(phase(70 * (1 + 0.5 * np.exp(-t / 0.02)))) * np.exp(-t / 0.09) * 0.9
    y += hp(r.standard_normal(len(t)), 5000) * np.exp(-t / 0.004) * 0.4
    return fades(y, 0.0005, 0.1)


# ---------------------------------------------------------------- voices
def growl(dur, r, f0=62, rough=30, grit=0.35, swell=0.4):
    """low synthetic growl / rumble: harmonic pulse with slow pitch drift, fast amplitude roughness, chest lowpass"""
    n = ns(dur)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.12 * smooth_noise(n, r, 3) + 0.15 * np.sin(np.pi * t / dur))
    ph = phase(f)
    y = sum(np.sin(k * ph + r.uniform(0, TAU)) / k ** 0.9 for k in range(1, 28))
    y *= 0.55 + 0.45 * (np.sin(TAU * rough * t * (1 + 0.1 * smooth_noise(n, r, 4))) > -0.2)
    w = np.sin(np.pi * t / dur) ** 2
    y = lp(y, 380, 2) * (1 - w) + lp(y, 900, 2) * w
    y += bp(colored(n, r, 0.6), 150, 900, 1) * grit * 0.5
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** (1 - swell)
    return fades(y * e, 0.02, 0.1)


def grunt(r, f0=110):
    """short Stegosaurus grunt: down-gliding hoarse burst"""
    dur = 0.45
    n = ns(dur)
    t = np.arange(n) / SR
    ph = phase(f0 * (1 - 0.35 * t / dur) * (1 + 0.03 * smooth_noise(n, r, 20)))
    y = sum(np.sin(k * ph) / k for k in range(1, 18)) * (0.6 + 0.4 * np.sin(TAU * 38 * t))
    y = lp(y, 700, 2) + bp(colored(n, r, 0.5), 300, 1500, 1) * 0.25
    return fades(y * _env(t, 0.03, 0.18), 0.005, 0.1)


# ---------------------------------------------------------------- tail, spike
def tail_whoosh(dur, r, peak=0.5, f_lo=180, f_hi=2400):
    """pitch-swept noise whoosh plus a low air push"""
    y = G.whoosh(dur, r, peak, f_lo, f_hi, 0.7, 0.18, 0.1)
    n = len(y)
    t = np.arange(n) / SR
    y += lp(colored(n, r, 1.5), 140, 2) * np.where(t < peak, (t / peak) ** 3, np.exp(-(t - peak) / 0.15)) * 0.8
    return fades(y, 0.005, 0.05)


def spike_impact(r):
    """spike into bone and flesh: thick wet thunk + bone crack + short squelch"""
    dur = 1.1
    t = tt(dur)
    n = len(t)
    y = np.sin(phase(95 * (1 + 0.8 * np.exp(-t / 0.025)))) * np.exp(-t / 0.16) * 2.0
    y += lp(colored(n, r, 1.0), 700, 2) * _env(t, 0.002, 0.1) * 1.6
    ck = modal(0.4, [(2100, 1.0, 0.012), (3300, 0.8, 0.008), (4700, 0.5, 0.006), (1200, 0.7, 0.02)], r)
    ck += hp(r.standard_normal(len(ck)), 2500) * np.exp(-tt(0.4) / 0.004) * 0.8
    y[:len(ck)] += np.concatenate([ck[: len(ck)]]) * 0.9
    sq = G.bubbles(dur, r, 120 * np.exp(-t / 0.15) + 5, 200, 1200, (0.01, 0.035), np.exp(-t / 0.25)) * 0.6
    return fades(y + sq, 0.0005, 0.25)


# ---------------------------------------------------------------- beds (stereo)
def river_bed(dur, r):
    return G.water_bed(dur, r, close=0.55, slosh_rate=0.35) * 0.8 + G.breeze(dur, r, 0.25)


def jurassic_bed(dur, r):
    """floodplain air: wind in conifers, far water, insect buzz and clicks, rare far low calls (no birds)"""
    n = ns(dur)
    t = np.arange(n) / SR
    out = G.breeze(dur, r, 0.9, gust=0.12, bright=700)
    out += G.water_bed(dur, r, close=0.12, slosh_rate=0.15) * 0.5
    for v in range(4):                                         # cicada-ish drones with slow tremolo
        f = r.uniform(3200, 5400)
        am = np.clip(0.5 + 0.5 * np.sin(TAU * r.uniform(0.2, 0.5) * t + r.uniform(0, TAU)), 0, 1) ** 2
        buzz = np.sin(TAU * f * t) * (0.6 + 0.4 * np.sign(np.sin(TAU * r.uniform(90, 140) * t))) * am
        out += np.array([0.5 + 0.5 * (v % 2), 1 - 0.5 * (v % 2)])[:, None] * lp(buzz, 6000, 1)[None, :] * 0.03
    for _ in range(int(dur * 1.2)):                            # insect clicks
        i = r.integers(0, max(1, n - 400))
        c = hp(r.standard_normal(300), 3500) * np.exp(-np.arange(300) / 40) * r.uniform(0.05, 0.2)
        out[r.integers(0, 2), i:i + 300] += c[: n - i]
    k = 0
    while k < int(dur / 9):                                    # distant low call, glides down
        tc = r.uniform(2, max(2.1, dur - 3))
        d = 1.6
        tl = tt(d)
        call = np.sin(phase(r.uniform(85, 125) * (1 - 0.25 * tl / d))) * np.sin(np.pi * tl / d) ** 2 * 0.07
        call = lp(call, 300, 2)
        i = ns(tc)
        out[:, i:i + len(call)] += (call[: n - i] * np.array([r.uniform(0.3, 1), r.uniform(0.3, 1)])[:, None])
        k += 1
    return out


def desk_bed(dur, r):
    """quiet modern room: low air tone, faint mains hum, very soft distant clock-less hush"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.5), 500, 2) * 0.6 + np.sin(TAU * 100 * t) * 0.02 + np.sin(TAU * 50 * t) * 0.015
    return widen(y, r, 9, 0.6)


# ---------------------------------------------------------------- desk
def thumb_press(r, dur=0.7):
    """thumb pressed into cork: soft pad thump + rubbery squeak sliding up"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.5), 300, 2) * _env(t, 0.06, 0.12) * 1.2
    sq_env = np.clip((t - 0.05) / 0.04, 0, 1) * np.clip((0.5 - t) / 0.12, 0, 1)
    f = 900 + 500 * np.clip(t / 0.5, 0, 1) + 40 * smooth_noise(n, r, 25)
    sq = np.sin(phase(f)) * (0.7 + 0.3 * np.sin(TAU * 55 * t)) + 0.3 * np.sin(2 * phase(f))
    y += sq * sq_env * 0.35 + bp(colored(n, r, 0.3), 1200, 4500, 1) * sq_env * 0.12
    return fades(y, 0.003, 0.1)


def tack_tock(r):
    t = tt(0.35)
    y = modal(0.35, [(780, 1.0, 0.05), (1250, 0.6, 0.035), (2300, 0.3, 0.02)], r)
    y += hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.003) * 0.5
    return fades(y, 0.0005, 0.1)


def ping(r, f=1760.0, dur=1.4):
    """pressure chime: clean bell with inharmonic partials"""
    return modal(dur, [(f, 1.0, 0.7), (f * 2.76, 0.35, 0.3), (f * 5.4, 0.12, 0.12), (f * 1.003, 0.5, 0.8)], r)


def xray_whoosh(dur, r):
    """rising scan sweep"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = G.whoosh(dur, r, dur * 0.7, 400, 5000, 0.6, 0.2, 0.2)
    f = 300 * 2 ** (3 * t / dur)
    y[:n] += np.sin(phase(f)) * (t / dur) ** 2 * 0.25
    return fades(y, 0.01, 0.1)


def xray_hum(dur, r):
    """x-ray machine: mains hum harmonics, slow throb, faint high whine"""
    n = ns(dur)
    t = np.arange(n) / SR
    y = sum(np.sin(TAU * 60 * k * t + k) / k ** 0.8 for k in range(1, 7)) * (0.8 + 0.2 * np.sin(TAU * 0.7 * t))
    y += 0.05 * np.sin(TAU * 4100 * t) * (0.5 + 0.5 * smooth_noise(n, r, 0.5))
    y += lp(colored(n, r, 1.0), 900, 1) * 0.15
    return fades(y, 0.4, 0.4)


def bone_shimmer(dur, r):
    """crystalline growth: rising density of bright bell partials"""
    n = ns(dur)
    out = np.zeros(n)
    for _ in range(int(dur * 28)):
        tc = dur * r.uniform(0, 1) ** 0.7
        f = r.choice([2093, 2637, 3136, 3520, 4186, 5274]) * r.uniform(0.995, 1.005)
        d = modal(0.5, [(f, 1.0, 0.12), (f * 2.01, 0.3, 0.05)], r) * r.uniform(0.2, 1.0) * (0.3 + tc / dur)
        i = ns(tc)
        out[i:i + len(d)] += d[: n - i]
    return fades(out, 0.01, 0.3)


def fit_click(r):
    """satisfying fit: crisp click, tiny low seat thunk, soft chime"""
    t = tt(1.2)
    y = hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.004) * 1.0
    y += modal(1.2, [(1400, 1.0, 0.02), (2200, 0.6, 0.015)], r)
    y += np.sin(TAU * 110 * t) * np.exp(-t / 0.05) * 0.7
    y += np.where(t > 0.06, modal(1.2, [(1318, 0.5, 0.5), (1975, 0.35, 0.45)], r) * 0.5, 0)
    return fades(y, 0.0005, 0.2)
