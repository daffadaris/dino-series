# Every sound effect + ambience bed of "Down to the Toes" (Allosaurus gnaws a dead Allosaurus, Morrison Fm) as a cue list timed to
# the picture frames (timeline.py reads story.ts), rendered into one stereo SFX stem. Each EVENT has a "naive" level (LU relative to the
# voice, max momentary) and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not reduced. Reaction sounds land 0-2 frames early.
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "audio_kit"))
import numpy as np
from dsp import (TAU, phase, SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import sfx_gen as G
import sfx_dino as D
import instruments as I
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0
fr = T.fr
PI = math.pi


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None, frame=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.frame = frame
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _frames_of(period, phase0, f0, f1, t_off=0.0):
    """frames f0 <= f < f1 of the events at t = t_off + phase0 + k * period (seconds)"""
    out, k = [], 0
    while True:
        f = round((t_off + phase0 + k * period) * T.FPS)
        if f >= f1:
            return out
        if f >= f0:
            out.append(f)
        k += 1


# ------------------------------------------------ ep06-local generators (mono unless noted; levels are normalised by render())
def _sum(*xs):
    n = max(len(x) for x in xs)
    return sum(np.pad(x, (0, n - len(x))) for x in xs)


def chew(r, size=1.0, wet=0.4):
    """one gnaw: teeth rasp on bone + a low jaw thump; size<1 is the human"""
    d = 0.2
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 700 * (2 - size), 3800, 1) * np.exp(-t / 0.05) * (1 - np.exp(-t / 0.004))
    y += G.stick_slip(d, r.uniform(150, 260), r, 0.3)[: len(t)] * 0.4 * np.exp(-t / 0.08)
    y += np.sin(phase(70 * size * (1 + 0.4 * np.exp(-t / 0.02)))) * np.exp(-t / 0.05) * 0.5 * size
    y += wet * G.bubbles(d, r, 90, 300, 1500, (0.004, 0.012)) * 0.3
    return fades(y, 0.001, 0.05)


def bone_scrape(r):
    d = 0.45
    t = tt(d)
    y = bp(G.stick_slip(d, 700 - 300 * t / d, r, 0.3)[: len(t)], 1200, 6500, 1) * np.sin(np.pi * t / d) ** 0.7
    y += hp(r.standard_normal(len(t)), 2500) * 0.15 * np.sin(np.pi * t / d)
    return fades(y, 0.003, 0.04)


def sniff(r):
    d = 0.35
    t = tt(d)
    y = bp(r.standard_normal(len(t)), 900, 5000, 1) * (np.exp(-((t - 0.07) / 0.05) ** 2) + 0.8 * np.exp(-((t - 0.2) / 0.06) ** 2))
    return fades(y, 0.005, 0.05)


def seal_pop(r):
    """fridge door seal unsticking: a soft rubbery 'pfft-tak' + a thud of the handle"""
    d = 0.5
    t = tt(d)
    y = lp(r.standard_normal(len(t)), 1100, 2) * np.exp(-((t - 0.1) / 0.09) ** 2)
    y += np.sin(phase(150 * np.exp(-t / 0.05))) * np.exp(-t / 0.03) * 0.6 * (t > 0.17)
    return fades(y, 0.004, 0.08)


def fridge_bed(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    y = (np.sin(TAU * 50 * t) * 0.5 + np.sin(TAU * 100 * t) * 0.35 + np.sin(TAU * 150 * t + 1) * 0.12) * (1 + 0.08 * np.sin(TAU * 0.7 * t))
    y += lp(colored(n, r, 1.3), 400, 2) * 0.5
    return widen(y, r, 7, 0.4)


def room_tone(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    y = lp(colored(n, r, 1.6), 350, 2) * 0.8 + np.sin(TAU * 50 * t) * 0.04
    return widen(y, r, 9, 0.5)


def sand_hiss(dur, r):
    n = ns(dur)
    env = (0.5 + 0.5 * smooth_noise(n, r, 1.5)) * np.sin(np.pi * np.arange(n) / n) ** 0.5
    return widen(bp(r.standard_normal(n), 2500, 9000, 1) * env, r, 5, 0.7)


def cues():
    C = []
    R = rng(6101)
    rr = lambda: rng(int(R.integers(1 << 30)))
    E = T.EV
    S = T.SHOTS

    def add(frame, name, desc, gen, naive, **kw):
        C.append(Cue(frame / T.FPS, name, desc, gen, naive, frame=frame, **kw))

    def ev(frame, name, desc, fn, naive, anchor=0.0, **kw):
        add(frame, name, desc, (lambda r=rr(), fn=fn: (fn(r), anchor)), naive, **kw)

    def steps(f0, f1, period, name, desc, fn, naive, p0=0.0, p1=0.0, phase0=0, **kw):
        n = max(1, (f1 - f0) // period)
        for k, f in enumerate(range(f0 + phase0, f1, period)):
            ev(f, name, desc, fn, naive, p=p0 + (p1 - p0) * k / n, group=name, **{"send": 0.2, **kw})

    def chews(f0, f1, period, name, desc, fn, naive, fade=0.0, **kw):
        r_ = rng(f0)
        k = 0
        for f in range(f0, f1, period):
            j = int(r_.integers(-2, 3))
            ev(f + j, name, desc, fn, naive - fade * k / max(1, (f1 - f0) // period), group=name, **{"send": 0.2, **kw})
            k += 1

    def bed(t0, t1, name, desc, fn, lv, seed, fade=0.25):
        def g(fn=fn, dur=t1 - t0, s=seed):
            x = fn(dur, rng(s))
            x = np.atleast_2d(x) if x.ndim == 1 else x
            return fades(x, fade, fade), 0.0
        C.append(Cue(t0, name, desc, g, lv, kind="bed", send=0.0))

    # ------------------------------------------------ beds
    segs = []
    for i in sorted(S):
        a, b, pl = S[i][:3]
        if segs and segs[-1][2] == pl and segs[-1][1] == a:
            segs[-1][1] = b
        else:
            segs.append([a, b, pl])
    for k, (a, b, pl) in enumerate(segs):
        t0, t1 = max(0.0, (a - 8) / T.FPS), min(T.DUR, (b + 8) / T.FPS)
        if pl == "plain":
            bed(t0, t1, "bed_plain", f"Morrison dry season: hot dry wind, cicada-ish buzz, insect ticks (frames {a}-{b})", D.jurassic_bed, -28, 700 + k)
            bed(t0, t1, "bed_wind", f"dry hot wind, brighter (frames {a}-{b})", lambda d, r: G.breeze(d, r, 1.0, gust=0.1, bright=1500), -34, 720 + k)
            bed(t0, t1, "bed_river", f"low river trickle, far (frames {a}-{b})", lambda d, r: G.water_bed(d, r, close=0.25, slosh_rate=0.2), -37, 740 + k)
        elif pl == "kitchen":
            bed(t0, t1, "bed_kitchen", f"night kitchen room tone hum (frames {a}-{b})", room_tone, -31, 760 + k)
        else:
            bed(t0, t1, "bed_table", f"quiet lab room (frames {a}-{b})", D.desk_bed, -32, 780 + k)
    bed((E["fridge"] + 5) / 30, (E["matchCut"] + 8) / 30, "bed_fridge", "fridge compressor hum once the door is open (565-698)", fridge_bed, -31, 790, 0.4)
    bed((E["burial"][0] - 4) / 30, (E["burial"][1] + 4) / 30, "bed_sand", "sand hiss, swelling over the time-lapse (1510-1591)", sand_hiss, -29, 795, 0.6)

    # ------------------------------------------------ shot 1 hook: gnawing, stops at hookLook
    chews(2, E["hookLook"] - 2, 13, "allo_chew", "Allosaurus gnaws the dead foot", lambda r: chew(r, 1.0), -12, p=0.05)
    ev(E["hookLook"] - 1, "gulp", "it freezes: last swallow, then a beat of silence", lambda r: D.grunt(r, 120) * 0.5, -18, send=0.2)
    ev(E["flash"] - 8, "flash_whoosh", "whoosh into the white flash", lambda r: D.tail_whoosh(0.75, r, 0.33, 400, 3800), -5, anchor=0.33, send=0.2)
    ev(E["flash"], "flash_whump", "low whump under the flash", lambda r: D.step(r, 1.0), -9, send=0.2)

    # ------------------------------------------------ 2-4 wide, walk, ferns
    ev(150, "far_call", "distant low call over the dry floodplain", lambda r: D.growl(1.6, r, 90, 12, 0.1, 0.8), -25, lpf=500, p=0.5, send=0.5)
    steps(268, 343, 24, "allo_step", "Allosaurus walks on dry mud (dull thuds, dust crackle)", lambda r: D.step(r, 1.0) * 0.8 + hp(r.standard_normal(ns(0.9)), 2500) * np.exp(-tt(0.9) / 0.04) * 0.05, -13, 0.4, -0.2)
    ev(344, "fern_push", "head pushes through dry ferns (rustle)", lambda r: D.fern_rustle(1.2, r, 1.2), -15, p=0.1, send=0.2)
    ev(356, "fern_push2", "fronds snap back", lambda r: D.fern_rustle(0.6, r, 0.9), -20, p=-0.1, send=0.2)

    # ------------------------------------------------ 5-6 sniff, tug, scrape
    for f, p in ((444, -0.1), (452, 0.1)):
        ev(f, "sniff", "Allosaurus sniffs the carcass", sniff, -16, p=p, send=0.15, group="sniff")
    ev(E["sniff"] + 8, "sigh", "disappointed low grunt", lambda r: D.grunt(r, 95) * 0.7, -17, send=0.2)
    ev(E["tug"], "bone_creak", "bone tugs and creaks (468-510)", lambda r: G.creak(1.4, r, 50, 90, scale=1.6), -16, send=0.2)
    ev(E["tug"] + 20, "tug_grunt", "effort grunt", lambda r: D.grunt(r, 85) * 0.8, -18, send=0.2)
    ev(E["scrape"] - 14, "scrape", "teeth scrape along the bone", bone_scrape, -11, send=0.2)
    ev(E["scrape"], "bone_crunch", "scrape + crunch (kick 516)", lambda r: _sum(G.wood_crack(r) * 0.6, D.fern_crunch(r) * 0.8), -4, send=0.25)
    ev(E["scrape"] + 3, "bone_thud", "jerk back: low thud", lambda r: D.step(r, 1.0), -11, send=0.25)
    ev(E["scrape"] + 8, "chips", "bone chips patter", lambda r: G.rattle(0.35, r, 40) * 0.6, -22, send=0.3)

    # ------------------------------------------------ 7-8 kitchen
    ev(E["fridge"] - 10, "seal", "fridge door seal unsticks", seal_pop, -13, p=0.1, send=0.2)
    ev(E["fridge"] - 6, "door_creak", "door swings open: long creak", lambda r: G.creak(1.0, r, 70, 130, scale=0.9), -15, p=0.15, send=0.2)
    ev(E["fridge"] + 18, "light_buzz", "fridge light flicks on: tiny thunk", lambda r: D.tack_tock(r) * 0.5, -22, send=0.15)
    ev(596, "shelf_slide", "a shelf rattle as the camera pushes in", lambda r: G.rattle(0.4, r, 20) * 0.5, -26, send=0.2)
    ev(E["wing"], "bottle_clink", "mustard bottle clinks against the glass shelf", lambda r: G.clink(r, 3100, 0.25, 0.8), -12, p=0.2, send=0.25)
    ev(E["wing"] + 6, "clink_ring", "small second tick", lambda r: G.clink(r, 4100, 0.12, 0.5) * 0.5, -22, p=0.2, send=0.25)
    chews(E["gnaw"], E["matchCut"] - 1, 11, "human_gnaw", "human gnaws the chicken wing", lambda r: chew(r, 0.45, 0.8), -15, p=-0.05)

    # ------------------------------------------------ 9 match cut, Allosaurus gnaws the toe, pull back
    ev(E["matchCut"] - 2, "match_whoosh", "match cut: wing bone to toe", lambda r: G.whoosh(0.5, r, 0.3, 500, 3500, 0.7, 0.15, 0.2), -14, anchor=0.3, send=0.2)
    chews(E["matchCut"] + 4, 748, 14, "allo_chew", "Allosaurus gnaws the toe", lambda r: chew(r, 1.0), -12, p=0.05)
    ev(745, "pullback_whoosh", "slow pull back", lambda r: G.whoosh(1.8, r, 0.9, 200, 1200, 0.9, 0.5, 0.1), -24, anchor=0.9, send=0.2)
    chews(750, 812, 15, "allo_chew_far", "chewing carries on, farther away", lambda r: chew(r, 1.0), -17, fade=6, p=0.05, lpf=2500)

    # ------------------------------------------------ 10-12 table
    ev(825, "slide1", "camera slides along row 1", lambda r: G.whoosh(1.2, r, 0.5, 250, 1400, 0.9, 0.4, 0.05), -26, anchor=0.5, send=0.15, group="slide")
    for k, f in enumerate((835, 840, 845)):
        ev(f, "mark", f"tooth mark {k + 1} scratched into a bone", lambda r: _sum(D.tack_tock(r) * 0.4, G.stick_slip(0.1, 400, r, 0.3)[: ns(0.1)] * 0.15), -5 if k == 1 else -13, p=-0.3 + 0.3 * k, send=0.15, group="mark")
    ev(E["row2"] - 6, "slide2", "camera slides to the clean row", lambda r: G.whoosh(1.2, r, 0.5, 250, 1400, 0.9, 0.4, 0.05), -26, anchor=0.5, send=0.15, group="slide")
    ev(E["claw"] - 4, "slide3", "swoop into the claw close-up", lambda r: G.whoosh(0.7, r, 0.4, 400, 3000, 0.7, 0.2, 0.1), -20, anchor=0.4, send=0.15, group="slide")
    ev(E["claw"], "glint", "claw glint chime", lambda r: D.ping(r, 3300, 1.4), -11, send=0.35)

    # ------------------------------------------------ 13-16 scavenging, Ceratosaurus, shadow, own foot
    ev(1166, "plain_whoosh", "back to the plain", lambda r: G.whoosh(0.5, r, 0.25, 300, 2000, 0.8, 0.2, 0.1), -26, anchor=0.25, send=0.2)
    for k, f in enumerate((1175, 1196, 1214)):
        ev(f, "pick", "Allosaurus picks at scraps (small tears)", lambda r: chew(r, 0.8, 0.3) * 0.8, -17, p=0.05, send=0.2, group="pick")
    ev(1262, "look_grunt", "deadpan low hum while it looks around", lambda r: D.grunt(r, 100) * 0.6, -22, send=0.2)
    for k, f in enumerate(range(E["cerato"], E["shadow"] - 6, 19)):
        ev(f, "cerato_step", "Ceratosaurus steps in (lighter, quicker)", lambda r: D.step(r, 0.6), -14, p=-0.5 + 0.1 * k, send=0.2, group="cerato_step")
    dur = 1.7
    ev(E["shadow"], "shadow_whoosh", "huge shadow sweeps over (1335, kick)", lambda r: D.tail_whoosh(dur, r, 1.1, 90, 1600), -3, anchor=1.1, send=0.3)
    ev(E["shadow"] - 2, "shadow_boom", "very low impact under the shadow", lambda r: D.step(r, 1.0) * 1.2, -6, send=0.3)
    ev(E["shadow"] + 4, "shadow_rumble", "low rumble of something much bigger", lambda r: D.growl(2.2, r, 38, 10, 0.2, 0.3), -12, lpf=260, send=0.4)
    ev(E["shadow"] + 18, "gasp_a", "Allosaurus gasps", lambda r: D.grunt(r, 175), -17, p=0.2, send=0.2)
    ev(E["shadow"] + 21, "gasp_c", "Ceratosaurus squeaks", lambda r: D.grunt(r, 230) * 0.8, -18, p=-0.4, send=0.2)
    ev(E["ownFoot"] + 1, "own_gulp", "awkward gulp at its own foot", lambda r: D.grunt(r, 140) * 0.6, -18, send=0.2)
    ev(1428, "own_tick", "deadpan tick", lambda r: D.tack_tock(r) * 0.4, -22, send=0.15)

    # ------------------------------------------------ 17-18 dry season, burial time-lapse
    ev(E["dry"] - 4, "dry_gust", "hot gust over the cracked mud", lambda r: G.whoosh(2.0, r, 0.9, 200, 1400, 0.9, 0.6, 0.3), -23, anchor=0.9, send=0.3)
    for k, f in enumerate(range(1514, 1590, 11)):
        ev(f, "puff", "sand drifts over the bones (puff)", lambda r: G.whoosh(0.35, r, 0.12, 1500, 6000, 0.8, 0.2, 0.3), -23, p=-0.4 + 0.15 * (k % 6), send=0.2, group="puff")
    steps(1520, 1585, 26, "far_step", "dinosaurs pass in silhouette (far steps)", lambda r: D.step(r, 1.0), -22, 0.6, -0.6, lpf=450, send=0.4)

    # ------------------------------------------------ 19 finale
    steps(1595, 1668, 22, "allo_step", "Allosaurus returns across the mud", lambda r: D.step(r, 1.0) * 0.8, -15, 0.5, 0.1, phase0=2)
    for k, f in enumerate(range(1600, 1640, 14)):
        ev(f, "cerato_pick", "Ceratosaurus picks at the carcass", lambda r: chew(r, 0.7, 0.3), -17, p=-0.4, send=0.2, group="cerato_pick")
    steps(1645, 1700, 20, "cerato_leave", "Ceratosaurus leaves (fading steps)", lambda r: D.step(r, 0.6), -17, -0.3, -0.7, lpf=1500)
    chews(1678, 1712, 13, "allo_chew_end", "Allosaurus chews the toe again (callback to the hook)", lambda r: chew(r, 1.0), -13, fade=3, p=0.05)

    for kf in T.KICK_FRAMES:
        assert any(abs(c.frame - kf) <= 3 and c.naive >= -6 for c in C if c.frame is not None and c.kind == "event"), f"no strong sound on kick frame {kf}"
    return C


# ================================================================ render
def render(v_ref, on_event=None):
    """v_ref = integrated loudness of the voice stem (stereo). Returns (stereo stem, cue list with measured levels).
    on_event(cue, x, t0) is called with every placed (dry) event, for analysis."""
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    valley = make_ir(0.8, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, valley)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
