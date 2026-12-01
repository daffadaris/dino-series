# Every sound effect + ambience bed of "The Spike That Fit the Wound" (Allosaurus vs Stegosaurus, Morrison Fm) as a cue list timed to
# the picture frames (timeline.py reads story.ts), rendered into one stereo SFX stem. Each EVENT has a "naive" level (LU relative to the
# voice, max momentary) and is placed SFX_DB = -6 dB under it; BEDS (integrated) are not reduced. Reaction sounds land 0-2 frames early.
import math
import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "audio_kit"))
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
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


def cues():
    C = []
    R = rng(5101)
    rr = lambda: rng(int(R.integers(1 << 30)))
    E = T.EV
    S = T.SHOTS

    def add(frame, name, desc, gen, naive, **kw):
        C.append(Cue(frame / T.FPS, name, desc, gen, naive, frame=frame, **kw))

    def ev(frame, name, desc, fn, naive, anchor=0.0, **kw):
        add(frame, name, desc, (lambda r=rr(), fn=fn: (fn(r), anchor)), naive, **kw)

    def steps(f0, f1, period, name, desc, fn, naive, p0=0.0, p1=0.0, phase0=0):
        n = max(1, (f1 - f0) // period)
        for k, f in enumerate(range(f0 + phase0, f1, period)):
            ev(f, name, desc, fn, naive, p=p0 + (p1 - p0) * k / n, send=0.2, group=name)

    # ------------------------------------------------ beds: plain / desk, crossfading over the cuts; river under the bank shots
    segs = []
    for i in sorted(S):
        a, b, pl = S[i][:3]
        if segs and segs[-1][2] == pl and segs[-1][1] == a:
            segs[-1][1] = b
        else:
            segs.append([a, b, pl])
    for k, (a, b, pl) in enumerate(segs):
        t0, t1 = max(0.0, (a - 8) / T.FPS), min(T.DUR, (b + 8) / T.FPS)
        fn, lv, d = ((D.jurassic_bed, -27, "Jurassic floodplain: wind in conifers, far water, insects, rare far low calls") if pl == "plain"
                     else (D.desk_bed, -31, "desk: quiet room air + faint hum"))
        C.append(Cue(t0, f"bed_{pl}", f"{d} (frames {a}-{b})", (lambda fn=fn, dur=t1 - t0, s=700 + k: (fn(dur, rng(s)), 0.0)), lv, kind="bed", send=0.0))
    for k, (a, b, lv) in enumerate(((295, 473, -30), (1652, T.TOTAL, -29))):
        t0 = max(0.0, (a - 8) / T.FPS)
        t1 = min(T.DUR, (b + 8) / T.FPS)
        C.append(Cue(t0, "bed_river", f"river bed under the bank / shallows / finale (frames {a}-{b})",
                     (lambda dur=t1 - t0, s=800 + k: (D.river_bed(dur, rng(s)), 0.0)), lv, kind="bed", send=0.0))

    # ------------------------------------------------ hook (0-97)
    steps(10, 97, 24, "allo_step", "Allosaurus stalks through ferns (big steps)", lambda r: D.step(r, 1.0), -13, -0.3, 0.3)
    ev(30, "fern", "ferns brush past", lambda r: D.fern_rustle(0.8, r), -22, p=0.3, send=0.2)
    ev(66, "plink", "flash-forward: the spike-hole mark pings", lambda r: D.ping(r, 1480, 0.9), -17, send=0.3)
    ev(78, "allo_gasp", "Allosaurus looks back, shocked", lambda r: D.grunt(r, 170), -14, send=0.2)
    ev(97, "flash_whoosh", "whoosh into the white flash + low whump", lambda r: D.tail_whoosh(0.75, r, 0.33, 400, 3800), -5, anchor=0.33, send=0.2)
    ev(97, "flash_whump", "low whump under the flash", lambda r: D.step(r, 1.0), -8, send=0.2)

    # ------------------------------------------------ wide, feeding, bank, shallows, creep
    ev(125, "far_call", "distant low call over the floodplain", lambda r: D.growl(1.6, r, 90, 12, 0.1, 0.8), -24, lpf=500, p=0.5, send=0.5)
    for f in (188, 214, 240, 266, 286):
        ev(f, "stego_chew", "Stegosaurus tears and chews ferns", lambda r: D.fern_rustle(0.45, r, 1.3), -17, p=0.2, send=0.2, group="chew")
    ev(238, "stego_step", "Stegosaurus shifts a foot", lambda r: D.step(r, 0.0), -19, p=0.2, send=0.2)
    steps(300, 356, 24, "allo_step", "Allosaurus walks the bank", lambda r: D.step(r, 1.0, 0.0), -13, -0.5, 0.5)
    for k, f in enumerate((358, 378)):
        ev(f, "splash_step", "Allosaurus foot in the shallows", lambda r, k=k: D.splash_step(r, 1.0), -11, p=-0.2 + 0.4 * k, send=0.3, group="splash")
    ev(370, "drips", "water drips off the lifted foot", lambda r: G.bubbles(0.7, r, 60, 1500, 4000, (0.004, 0.012), rise=(10, 30)), -26, p=0.3, send=0.3)
    steps(394, 470, 26, "allo_creep", "Allosaurus creeps (slower, softer steps)", lambda r: D.step(r, 1.0) * 0.7, -17, 0.5, -0.3)
    ev(450, "fern_shadow", "the shadow reaches the ferns: fronds shiver", lambda r: D.fern_rustle(0.9, r, 1.0), -17, p=0.1, send=0.25)

    # ------------------------------------------------ lunge 1, fern crunch, lunge 2
    ev(473, "lunge_growl", "lunge: low growl", lambda r: D.growl(0.8, r, 66, 32, 0.5), -14, send=0.25)
    ev(480, "lunge_rush", "lunge: body rushing", lambda r: G.whoosh(0.5, r, 0.15, 200, 1600, 0.9, 0.2, 0.1), -17, anchor=0.15, send=0.2)
    ev(E["kick1"] - 1, "jaw_snap", "jaws snap shut on nothing (kick 492)", lambda r: D.jaw_snap(r), -3, send=0.3)
    ev(E["kick1"] + 1, "jaw_boom", "heavy landing under the snap", lambda r: D.step(r, 1.0), -11, send=0.25)
    ev(499, "fern_crunch", "jaws shut on a mouthful of ferns", lambda r: D.fern_crunch(r), -9, p=0.1, send=0.25)
    ev(512, "fern_drop", "fronds flutter and rain down", lambda r: D.fern_rustle(1.4, r, 0.8), -20, p=0.1, send=0.25)
    ev(520, "stego_step", "Stegosaurus steps aside", lambda r: D.step(r, 0.0), -12, p=-0.3, send=0.25)
    ev(540, "stego_grunt", "Stegosaurus grunts, unimpressed", lambda r: D.grunt(r, 105), -12, p=-0.2, send=0.25)
    ev(565, "lunge2_growl", "second lunge: growl", lambda r: D.growl(0.9, r, 70, 34, 0.5), -10, send=0.25)
    ev(572, "lunge2_rush", "second lunge: rush past the shoulder", lambda r: G.whoosh(0.7, r, 0.25, 200, 2200, 0.9, 0.25, 0.1), -13, anchor=0.25, p=0.3, send=0.2)
    ev(594, "overshoot", "the Allosaurus lands past the Stegosaurus", lambda r: D.step(r, 1.0), -11, p=0.5, send=0.3)
    ev(610, "allo_huff", "an annoyed huff", lambda r: D.growl(0.5, r, 85, 20, 0.7, 0.2), -20, p=0.5, send=0.25)

    # ------------------------------------------------ the turn, the swing, the hit
    ev(E["alloTurn"], "tail_whoosh1", "Allosaurus swings its tail wide for the turn", lambda r: D.tail_whoosh(1.2, r, 0.6), -11, anchor=0.6, p=-0.2, send=0.2)
    steps(655, 706, 17, "turn_step", "Allosaurus pivots, feet shuffle", lambda r: D.step(r, 1.0) * 0.8, -15, -0.3, 0.2)
    s0, s1 = E["stegoSwing"]
    ev(s0 + 4, "stego_effort", "Stegosaurus winds up with a grunt", lambda r: D.grunt(r, 95), -14, p=0.3, send=0.25)
    ev(s0 + 30, "stego_plant", "Stegosaurus plants its feet", lambda r: D.step(r, 0.0), -14, p=0.3, send=0.25)
    dur = (E["hit"] - s0) / T.FPS + 0.2
    ev(E["hit"], "swing_build", "Stegosaurus tail swing builds (710-830) and peaks at the hit", lambda r: D.tail_whoosh(dur, r, dur - 0.2, 150, 3000),
       -9, anchor=dur - 0.2, p=0.3, send=0.2, cut=(E["hit"] + 3) / T.FPS)
    ev(780, "spike_swish", "close on the four spikes: swish", lambda r: G.whoosh(0.7, r, 0.35, 700, 3500, 0.6, 0.15, 0.2), -17, anchor=0.35, p=0.3, send=0.2)
    ev(E["hit"] - 2, "spike_hit", "spike punches into the tail base (kick 848): wet thunk + bone crack", lambda r: D.spike_impact(r), -2, send=0.3)
    ev(E["hit"] + 4, "hit_yelp", "Allosaurus yelps", lambda r: D.grunt(r, 190), -9, p=-0.3, send=0.25)
    ev(E["hit"] + 12, "tail_slump", "the tail slumps and thumps down", lambda r: D.step(r, 1.0), -11, p=-0.3, send=0.3)
    ev(E["hit"] + 22, "dust", "dust and fern bits settle", lambda r: D.fern_rustle(1.2, r, 0.6), -24, send=0.3)
    ev(900, "hurt_growl", "pained low growl", lambda r: D.growl(1.2, r, 58, 18, 0.5, 0.6), -17, p=-0.3, send=0.3)

    # ------------------------------------------------ limp, look back
    steps(E["limp"], 1040, 24, "limp_step", "Allosaurus limps away (uneven steps)", lambda r: D.limp_step(r, 0), -14, -0.1, 0.5)
    steps(E["limp"] + 12, 1040, 24, "limp_drag", "the hurt side drags", lambda r: D.limp_step(r, 1), -16, -0.1, 0.5)
    ev(E["lookBack"] + 3, "wince", "Allosaurus winces at its tail", lambda r: D.grunt(r, 150) * 0.8, -15, p=0.4, send=0.25)
    ev(E["lookBack"] + 18, "droop", "the tail droops: soft thump", lambda r: D.limp_step(r, 1), -14, p=0.3, send=0.3)

    # ------------------------------------------------ desk: thumb, tack, force arrows, glow
    ev(E["thumb"] - 2, "thumb", "thumb presses cork: squeak + soft dent", lambda r: D.thumb_press(r), -13, send=0.15)
    ev(E["thumb"] + 24, "cork_release", "the thumb lifts off the cork", lambda r: D.thumb_press(r, 0.4) * 0.4, -22, send=0.15)
    ev(1165, "tack_set", "tack set on the cork", lambda r: D.tack_tock(r) * 0.5, -19, p=0.2, send=0.15)
    t0_, t1_ = E["tack"]
    ev(t0_, "tack_poke", "thumbtack point pokes in", lambda r: D.tack_tock(r) * 0.7, -11, p=0.2, send=0.15)
    ev(t0_ + 2, "tack_push", "thumb pushes the tack", lambda r: D.thumb_press(r, 0.4) * 0.6, -16, send=0.15)
    ev(t1_ - 1, "tack_in", "the tack goes in (kick ~1205): tock", lambda r: D.tack_tock(r) * 1.2, -4, p=0.2, send=0.2)
    for k in range(5):
        ev(E["arrows"] + 5 * k, "arrow", "force arrow appears", lambda r, k=k: D.tack_tock(r) * 0.4, -21 + k, p=-0.4 + 0.2 * k, send=0.2, group="arrows")
    ev(E["arrows"] + 40, "funnel", "arrows funnel into the point: rising sweep", lambda r: D.xray_whoosh(1.4, r) * 0.7, -15, anchor=1.3, send=0.2)
    ev(E["glow"], "ping", "pressure ping: the point glows", lambda r: D.ping(r), -7, send=0.35)
    ev(E["matchCut"] - 1, "match_whoosh", "match cut: tack point to spike tip", lambda r: G.whoosh(0.6, r, 0.3, 500, 4500, 0.7, 0.15, 0.2), -10, anchor=0.3, send=0.2)

    # ------------------------------------------------ replay
    ev(1392, "replay_swing", "replay: tail swing", lambda r: D.tail_whoosh(1.0, r, 0.8), -13, anchor=0.8, p=0.3, send=0.2)
    ev(1414, "replay_hit", "replay: spike touches the tail (soft)", lambda r: D.spike_impact(r) * 0.6, -13, send=0.3)

    # ------------------------------------------------ x-ray, new bone, infection, fit
    ev(1433, "xray_on", "x-ray inset scans on", lambda r: D.xray_whoosh(1.0, r), -12, anchor=0.9, send=0.2)
    C.append(Cue(1431 / 30, "xray_hum", "x-ray hum (frames 1431-1652)", (lambda dur=(1652 - 1431) / 30 + 0.3: (D.xray_hum(dur, rng(901)), 0.0)), -30, kind="bed", p=0.0, send=0.1))
    n0, n1 = E["newBone"]
    ev(n0, "bone_grow", "new bone grows around the hole: crystalline shimmer", lambda r: D.bone_shimmer((n1 - n0) / 30 + 0.2, r), -14, send=0.35)
    ev(E["infection"], "infection", "rough red rim: wet unease", lambda r: D.growl(1.0, r, 52, 14, 0.8, 0.5) + G.bubbles(1.0, r, 30, 200, 900, (0.01, 0.03)) * 0.4, -14, send=0.3)
    ev(E["fit"] - 18, "ghost_slide", "ghost spike slides toward the hole", lambda r: D.xray_whoosh(0.6, r) * 0.7, -15, anchor=0.55, send=0.2)
    ev(E["fit"] - 1, "fit_click", "the spike fits the hole: click", lambda r: D.fit_click(r), -6, send=0.3)

    # ------------------------------------------------ finale: wading away, Stegosaurus feeding
    for k, f in enumerate(range(1664, 1752, 22)):
        ev(f, "wade", "Allosaurus wades away (splash steps)", lambda r: D.splash_step(r, 1.0), -13 - k * 0.7, p=0.6 - 0.25 * k, send=0.3, group="wade")
    for f in (1675, 1705, 1730):
        ev(f, "stego_chew", "Stegosaurus keeps munching", lambda r: D.fern_rustle(0.45, r, 1.3), -19, p=-0.3, send=0.2, group="chew")
    ev(1700, "stego_content", "a contented grunt", lambda r: D.grunt(r, 100) * 0.8, -19, p=-0.3, send=0.25)

    # ------------------------------------------------ soft whooshes on crossfade shots
    for i, x in T.XFADE.items():
        ev(S[i][0], "whoosh_xfade", f"crossfade into shot {i} ({S[i][3]})", lambda r: G.whoosh(0.8, r, 0.32, 300, 1600, 0.9, 0.22, 0.1), -17, anchor=0.32, send=0.15, group="xfade")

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
