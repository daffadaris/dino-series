# Every sound effect + ambience bed of "The Dinosaurs That Came With Fool's Gold" (Bernissart Iguanodons, 1878-1940) as a cue list
# timed to the picture frames (timeline.py reads story.ts), rendered into one stereo SFX stem. Standard mix rule: each EVENT has a
# "naive" level (LU relative to the voice stem, measured as the event's max momentary loudness) and is placed SFX_DB = -6 dB under
# it; ambience BEDS (integrated loudness) are not reduced. Reaction sounds sit on the picture frame, 0-3 frames before the word.
# Beds switch on the shot's place (mine / yard / hall / cellar) with short fades over the cuts and crossfades.
import math
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal)
import sfx_gen as G
import sfx_bern as B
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
    R = rng(4101)
    rr = lambda: rng(int(R.integers(1 << 30)))
    E = T.EV
    S = T.SHOTS
    sf = T.sf

    def add(frame, name, desc, gen, naive, **kw):
        C.append(Cue(frame / T.FPS, name, desc, gen, naive, frame=frame, **kw))

    def ev(frame, name, desc, fn, naive, anchor=0.0, **kw):
        """event from fn(r) -> signal; fresh rng per cue (loop variables go into fn as default args)"""
        add(frame, name, desc, (lambda r=rr(), fn=fn: (fn(r), anchor)), naive, **kw)

    # ------------------------------------------------ ambience beds: one per run of shots in the same place
    segs = []
    for i in sorted(S):
        a, b, pl = S[i][:3]
        if segs and segs[-1][2] == pl and segs[-1][1] == a:
            segs[-1][1] = b
        else:
            segs.append([a, b, pl])
    BED = {"mine": (B.mine_bed, -28, "mine: low cavern rumble, distant drips, faint timber creak, lamp hiss"),
           "yard": (B.yard_bed, -28, "yard: March wind, distant pit machinery + winding wheel, crows, horses"),
           "hall": (B.hall_bed, -31, "hall: large-room air, echoing footsteps"),
           "cellar": (B.cellar_bed, -28, "cellar: close damp drips, muffled distant thuds")}
    for k, (a, b, pl) in enumerate(segs):
        t0 = max(0.0, (a - 6) / T.FPS)
        t1 = min(T.DUR, (b + 6) / T.FPS)
        fn, lv, d = BED[pl]
        C.append(Cue(t0, f"bed_{pl}", f"{d} (frames {a}-{b})", (lambda fn=fn, dur=t1 - t0, s=500 + k: (fn(dur, s), 0.0)), lv, kind="bed", send=0.0))

    # ------------------------------------------------ hook: picks on clay, the glitter, the white flash
    for i in (0, 1):
        for k in range(1, 6):
            f = round((k - i * 0.37) / 1.43 * T.FPS)
            if 0 <= f < 58:
                ev(f, "pick", f"miner {i + 1} swings the pick into the clay (frame {f})", lambda r, b=1.0 - 0.1 * i: B.pick_hit(r, b), -12,
                   p=-0.3 + 0.7 * i, send=0.2, group="picks")
    g = E["glitter"]
    ev(g - 2, "gasp", "miners gasp at the glitter", lambda r: _whoas(r) * 0.6, -15, send=0.2)
    ev(g, "glitter", "the log flashes gold: glittering chime", lambda r: B.chime(r, (96, 100, 103, 108), 0.05, 0.65), -8, send=0.3)
    for f in (g + 3, g + 8, g + 13):
        ev(f, "twinkle", "gold twinkles on", lambda r: B.chime(r, (int(r.choice([103, 105, 108, 112])),), 0.0, 0.45), -17, p=float(R.uniform(-0.4, 0.4)), send=0.3, group="twinkle")
    ev(T.FLASH_F, "flash_whoosh", "reverse swell into the white flash + soft low whoomp", lambda r: _flash(r)[0], -5, anchor=0.33, send=0.2)

    # ------------------------------------------------ museum glimpse, pithead run, the shaft
    ev(112, "murmur", "visitors murmur in the museum glimpse", lambda r: _murmur(1.6, r, 5), -21, lpf=3000, send=0.35)
    a4 = S[4][0]
    for f in _frames_of(0.8 / 4.2, 0.4 / 4.2, a4, S[4][1], a4 / T.FPS):
        ev(f, "run_step", "the miner runs across the pithead (4.2 m/s)", lambda r: B.step(r, 0.9), -17, p=0.6 - 1.2 * (f - a4) / 43, send=0.15, group="steps")
    ev(218 + 22, "shaft_whoosh", "camera drops down the shaft (frames 218-262): wind rushing past", lambda r: G.whoosh(1.6, r, 0.8, 200, 1800, 0.9, 0.5, 0.2), -11, anchor=0.8, send=0.15)
    ev(218, "cable_rattle", "cage cable clanks as it runs", lambda r: B.cable_rattle(1.5, r), -14, p=-0.3, send=0.2)
    ev(262, "landing", "the camera reaches the chamber: soft landing thud", lambda r: B.stone_thud(r, 0.7, 0.4), -13, send=0.2)
    ev(266, "timber_creak", "shaft timbers settle", lambda r: G.creak(0.9, r, 35, 70, G.TIMBER, [(0, 0), (0.4, 0.8), (1, 0)], scale=0.7) * 0.8, -20, p=-0.5, send=0.25)

    # ------------------------------------------------ fool's gold
    ev(355, "twinkle", "the pyrite still glitters", lambda r: B.chime(r, (100, 105), 0.04, 0.4), -18, send=0.3)
    ev(E["pyriteDud"], "pyrite_blip", "'fool's gold': the shine deflates", lambda r: B.pyrite_blip(r), -9, send=0.2)

    # ------------------------------------------------ telegraph, bench, crumbs
    for f in range(402, 490, 9):
        n = f - E["tap"]
        ev(f, "tap", "telegraph key tap" + (" (the big one)" if n == 0 else ""), lambda r, b=1.2 if n == 0 else 1.0: B.tele_click(r, b),
           -9 if n == 0 else -13 if abs(n) == 9 else -17, p=0.05, send=0.12, group="taps")
    c = E["crumbs"]
    ev(c, "dust", "dust puff as the bone crumbles on the bench", lambda r: B.poof(r), -18, p=0.2, send=0.15)
    ev(c + 1, "crumbs", "crumbs trickle off the bench", lambda r: B.trickle(1.0, r), -19, p=0.2, send=0.2)
    for k in range(7):
        ev(c + 2 * k, "crumb", "a crumb falls (frame %d)" % (c + 2 * k), lambda r: B.stone_thud(r, 0.2, 0.2) * 0.5, -22, p=0.1 + 0.05 * k, send=0.2, group="crumbs")

    # ------------------------------------------------ plaster, wagons
    for j, (ph, p) in enumerate(((0.0, -0.1), (1.5, 0.25))):
        for k in range(0, 12):
            f = round((PI / 2 + 2 * PI * k - ph) / 9 * T.FPS)
            if 547 < f < 605:
                ev(f, "slap", f"plaster slapped onto a bone block (miner {j + 11})", lambda r: B.slap(r), -14, p=p, send=0.2, group="slaps")
    a10, b10 = S[10][0], S[10][1]
    for i, c0 in enumerate((1.0, -4.8, -10.6)):
        for m in range(-6, 14):
            tw = (1.9 * (m / 4 - 0.23 * i) - 0.3 * i) / 2.8
            f = round((a10 / T.FPS + tw) * T.FPS)
            if a10 - 2 <= f < b10:
                x = c0 + 2.8 * tw + 2.75
                far = max(0.0, abs(x - 2) - 6)
                ev(f, "hoof", f"horse of wagon {i + 1} steps", lambda r, h=0.8 + 0.2 * (m % 2): B.hoof(r, h), -14 - min(8.0, 2.5 * far / 3),
                   p=float(np.clip((x - 2) / 9, -0.9, 0.9)), send=0.3, group="hooves")
        xm = c0 + 2.8 * 1.0 + 1.0
        C.append(Cue(a10 / T.FPS, "wagon", f"wagon {i + 1} rolls: wheels, creaking boards", (lambda r=rr(): (B.wagon_roll((b10 - a10) / 30 + 0.2, r), 0.0)),
                     -33 if i else -29, kind="bed", p=float(np.clip((xm - 2) / 9, -0.9, 0.9)), send=0.2))
    ev(a10 + 20, "snort", "a horse snorts", lambda r: B.snort(r), -22, p=0.2, send=0.2)

    # ------------------------------------------------ workshop, glue
    for f in (690, 712):
        ev(f, "clink", "a tool clinks on the bench", lambda r: G.clink(r, 2600, 0.3) * 0.8, -22, p=-0.1, send=0.3, group="clinks")
    a12, b12 = S[12][0], S[12][1]
    C.append(Cue(a12 / 30, "glue_bed", "glue vat: simmer, then rolling boil from frame 754", (lambda r=rr(): (_glue_bed((b12 - a12) / 30 + 0.2, r, (E["boil"] - a12) / 30), 0.0)), -27,
                 kind="bed", p=0.3, send=0.2))
    ev(E["boil"], "boil_up", "the glue bubbles up", lambda r: G.bubbles(0.6, r, 45, 120, 700, (0.01, 0.04), np.exp(-tt(0.6) / 0.25)) * 1.3, -11, p=0.3, send=0.25)
    ev(773, "tongs", "the tongs dip into the glue: plop", lambda r: B.drip(r, 420, 1.8) * 0.8, -17, p=0.3, send=0.3)

    # ------------------------------------------------ Brussels visitors, Janlet Wing
    a13 = S[13][0]
    ev(a13 + 2, "murmur", "visitors murmur in front of the mounts", lambda r: _murmur(2.4, r, 8), -15, lpf=3200, send=0.35)
    ev(a13 + 12, "ooh", "visitors 'ooh'", lambda r: _whoas(r) * 0.7, -17, send=0.3)

    # ------------------------------------------------ the crack runs through the mount, the chunk falls
    k0 = E["crack"]
    ev(k0, "crack", "a crack runs along the mounted bone (frame 886, 'crumble')", lambda r: B.bone_crack(r), -8, p=0.1, send=0.3)
    for f in (k0 + 7, k0 + 13):
        ev(f, "crack_tick", "the crack creeps on", lambda r: B.bone_crack(r) * 0.5, -16, p=0.1, send=0.3, group="crack_ticks")
    d = E["drop"]
    ev(d - 2, "gasp", "visitors gasp", lambda r: _whoas(r), -13, send=0.3)
    ev(d, "chunk_drop", "a chunk breaks off the mount (kick frame 940): bone crack + heavy thud", lambda r: B.chunk_thud(r, 1.0), -3, p=0.1, send=0.3)
    ev(d + 10, "chunk_land", "the chunk lands on the plinth (frame 950, cast.ts fall) and dust puffs", lambda r: B.stone_thud(r, 0.7, 0.45) + 0.5 * B.poof(r), -10, p=0.1, send=0.3)

    # ------------------------------------------------ scraping, inside the bone
    for k in range(-1, 12):
        t_k = (k * PI - PI / 2) / 13.0
        f = round(t_k * T.FPS)
        if S[16][0] <= f < S[16][1] - 3:
            ev(f, "scrape", "knife scrapes the bone (stroke %d)" % k, lambda r: B.scrape(r), -16, p=0.1 * (1 if k % 2 else -1), send=0.2, group="scrape")
            if k % 3 == 0:
                ev(f + 5, "gold_tink", "a flake of pyrite pings off", lambda r: G.clink(r, 3600, 0.15) * 0.6, -24, p=0.2, send=0.3, group="flakes")
    i0 = E["inside"]
    ev(i0 - 3, "reveal", "the bone is cut open: soft low thump", lambda r: B.stone_thud(r, 0.5, 0.4) * 0.8, -15, send=0.3)
    ev(i0, "sparkle", "crystals inside the bone sparkle", lambda r: B.crystal_sparkle(r, 5), -11, send=0.35)
    for k in range(1, 4):
        ev(i0 + 3 * k, "twinkle", "crystal twinkle", lambda r: B.chime(r, (int(r.choice([105, 108, 112])),), 0.0, 0.4), -19, p=float(R.uniform(-0.3, 0.3)), send=0.35, group="twinkle")

    # ------------------------------------------------ freezer, ice, glass
    bi = E["bottleIn"]
    ev(bi - 22, "bottle_lift", "the bottle is lifted", lambda r: B.bottle_clink(r) * 0.4, -21, p=-0.3, send=0.3)
    ev(bi, "bottle_clink", "bottle goes into the freezer: glass clink", lambda r: B.bottle_clink(r), -11, p=-0.1, send=0.3)
    C.append(Cue(S[18][0] / 30, "freezer_hum", "freezer hum and cold air", (lambda r=rr(): (B.freezer_hum((S[19][1] - S[18][0]) / 30, r), 0.0)), -33,
                 kind="bed", p=-0.2, send=0.15))
    ic, bc = E["ice"], E["bottleCrack"]
    ev(ic, "ice", "water turns to ice: freezing crackle", lambda r: B.freeze_crackle((bc - ic) / 30 + 0.05, r), -12, p=-0.1, send=0.25)
    ev(bc, "bottle_crack", "the bottle splits (kick frame 1182): glass crack + shards", lambda r: B.glass_crack(r), -3.5, p=-0.1, send=0.3)

    # ------------------------------------------------ damp, crystals
    for k in range(6):
        for m in range(40, 60):
            tm = (m - k / 6) / 0.7
            f = round(tm * T.FPS)
            if S[20][0] <= f < S[20][1]:
                ev(f, "drip", "drip in the damp air", lambda r: B.drip(r), -15, p=float(np.clip((-8 + 3.3 * k + 3) / 9, -0.9, 0.9)), send=0.5, group="drips")
    g0, g1 = E["grow"]
    ev(g0, "crystal_creak", "crystals grow and creak in the bone (frames 1279-1311)", lambda r: B.crystal_creak((g1 - g0) / 30, r), -12, p=0.1, send=0.3)
    ap = E["apart"]
    ev(ap, "bone_apart", "the bone is pushed apart (kick frame 1311)", lambda r: B.crystal_crack(r), -5, p=0.1, send=0.3)
    ev(ap + 3, "shards", "crystal shards tinkle", lambda r: B.crystal_sparkle(r, 4) * 0.7, -17, p=0.2, send=0.35)

    # ------------------------------------------------ swings, dismantle, soak, glass
    for k in range(0, 80):
        f = round(k * PI / 2.4 * T.FPS)
        if S[22][0] + 3 <= f < S[22][1] - 8:
            ev(f, "mount_creak", "the cracked mount creaks as the temperature swings", lambda r: G.creak(0.9, r, 25, 60, G.TIMBER, [(0, 0), (0.4, 0.8), (1, 0)], scale=0.7) * 0.9,
               -15, p=0.0, send=0.35, group="mount")
    a23 = S[23][0]
    ev(a23, "rope", "rope and pulley creak as the skull is lowered (frames 1412-1449)", lambda r: B.rope_creak(1.3, r), -12, p=-0.2, send=0.3)
    ev(a23 + 14, "rope", "pulley squeals", lambda r: B.rope_creak(0.7, r) * 0.7, -17, p=-0.2, send=0.3, group="rope2")
    ev(a23 + 36, "skull_down", "the skull is set down", lambda r: B.crate_thump(r, 0.8), -15, p=-0.2, send=0.3)
    a24 = S[24][0]
    ev(a24, "slosh", "liquid sloshes in the soaking tank", lambda r: B.slosh(1.8, r), -17, p=0.4, send=0.25)
    ev(a24 + 30, "slosh", "tank slosh again", lambda r: B.slosh(1.6, r), -19, p=0.4, send=0.25, group="slosh2")
    for k in range(3):
        for m in range(30, 60):
            f = round((m + 0.85 - k / 3) / 0.8 * T.FPS)
            if S[24][0] <= f < S[24][1]:
                ev(f, "pop", "a bubble pops in the tank", lambda r: B.drip(r, 700) * 0.6, -23, p=0.3 + 0.1 * k, send=0.3, group="pops")
    gl = E["glass"]
    ev(gl[0], "glass_slide", "glass cases slide down over the mounts and settle (frames 1524-1548)", lambda r: B.glass_slide(r), -10, send=0.35)
    ev(gl[1] + 2, "glass_settle", "the glass settles: soft ring", lambda r: B.chime(r, (100, 105), 0.05, 0.35), -20, send=0.4)

    # ------------------------------------------------ 1940: crates, the stairs, the cellar, the bomb, the drip
    a26 = S[26][0]
    t1 = a26 / T.FPS - 0.5
    for f in (1576, 1600, 1624):
        if f >= a26 - 4:
            ev(f, "carry_step", "crate carriers step (1 m/s)", lambda r: B.step(r, 0.8) + 0.5 * B.step(r, 0.7), -16, p=-0.2, send=0.3, group="steps")
    for f, nv in ((1600, -15), (1614, -14), (1630, -14)):
        ev(f, "crate_thump", "a crate is set down on the pile", lambda r: B.crate_thump(r), nv, p=-0.4, send=0.3, group="crate_thumps")
    for k, f in enumerate((1622, 1629, 1636)):
        ev(f, "stair", "boots on the stairs down", lambda r, h=1.0 - 0.15 * k: B.step(r, h, True), -17, p=-0.5, send=0.35, group="stairs")
    a27 = S[27][0]
    for k, f in enumerate((a27 + 2, a27 + 9, a27 + 16)):
        ev(f, "stair", "steps down into the cellar", lambda r, h=0.9 - 0.15 * k: B.step(r, h, True) * h, -19 - k, p=0.5, send=0.3, group="stairs")
    bm = E["bomb"]
    ev(bm, "bomb_swell", "the air pressure swells before the bomb", lambda r: G.whoosh(0.5, r, 0.4, 60, 400, 1.0, 0.1, 0.0), -15, anchor=0.4, send=0.2)
    ev(bm - 1, "gasp", "workers flinch", lambda r: _whoas(r) * 0.6, -15, send=0.2)
    ev(bm, "bomb", "a bomb thuds far above (kick frame 1687): deep boom, rubble", lambda r: B.bomb_thud(r), -3, send=0.3)
    ev(bm + 5, "dust_patter", "dust falls and patters", lambda r: B.dust_patter(1.6, r), -19, send=0.25)
    dr = E["drip"]
    ev(dr, "big_drip", "one big drip lands on the crate: plink", lambda r: B.drip(r, 780, 1.6), -8, p=-0.2, send=0.5)
    for f, nv in ((dr + 20, -22), (dr + 31, -25)):
        ev(f, "drip", "another drip", lambda r: B.drip(r), nv, p=-0.2, send=0.4, group="drips")
    a29 = S[29][0]
    t1 = a29 / T.FPS - 0.3
    P_ = 0.8 / 1.1
    for f in _frames_of(P_, P_ / 2, a29, S[29][1], t1):
        ev(f, "carry_step", "crates carried back upstairs (1.1 m/s)", lambda r: B.step(r, 0.75) + 0.5 * B.step(r, 0.65), -16, p=-0.5 + 0.8 * (f - a29) / 56, send=0.3, group="steps")
    for f in (a29 + 18, a29 + 44):
        ev(f, "crate_thump", "a crate bumps on the stair edge", lambda r: B.crate_thump(r, 0.7), -17, p=-0.3, send=0.3, group="crate_thumps")

    # ------------------------------------------------ soft whooshes on the crossfade shots
    for i, x in T.XFADE.items():
        a = T.SHOTS[i][0]
        ev(a, "whoosh_xfade", f"crossfade into shot {i} ({T.SHOTS[i][3]})", lambda r: G.whoosh(0.8, r, 0.32, 300, 1600, 0.9, 0.22, 0.1), -15, anchor=0.32, send=0.15, group="xfade")

    # every impact kick must carry a strong sound
    for kf in T.KICK_FRAMES:
        assert any(abs(c.frame - kf) <= 3 and c.naive >= -6 for c in C if c.frame is not None and c.kind == "event"), f"no strong sound on kick frame {kf}"
    return C


def _glue_bed(dur, r, boil_t):
    n = ns(dur)
    t = np.arange(n) / SR
    rate = np.interp(t, [0, boil_t - 0.1, boil_t + 0.3, dur], [3.0, 4.0, 26.0, 30.0])
    amp = np.interp(t, [0, boil_t - 0.1, boil_t + 0.3, dur], [0.25, 0.3, 1.0, 1.0])
    y = G.bubbles(dur, r, rate, 100, 900, (0.01, 0.045), amp) * 1.0
    y += lp(colored(n, r, 1.0), 500, 1) * amp * 0.25 + hp(r.standard_normal(n), 3500) * 0.01 * amp
    return fades(y, 0.2, 0.3)


def _flash(r):
    dur = 0.75
    y = G.whoosh(dur, r, 0.33, 500, 4200, 0.9, 0.09, 0.4)
    t = tt(dur)
    boom = np.where(t > 0.33, np.exp(-(t - 0.33) / 0.12) * np.sin(2 * np.pi * 62 * (t - 0.33)), 0) * 0.8
    return widen(y + boom, r, 12, 0.9), 0.33


def _murmur(dur, r, voices, early=False):
    n = ns(dur)
    out = np.zeros((2, n))
    for v in range(voices):
        kind = r.uniform()
        base, scale = ((r.uniform(95, 140), r.uniform(0.95, 1.05)) if kind < 0.45 else
                       (r.uniform(175, 235), r.uniform(1.12, 1.2)) if kind < 0.85 else (r.uniform(260, 330), r.uniform(1.25, 1.35)))
        y = G.babble(dur, r, base, scale, r.uniform(3.6, 4.8), r.uniform(0.55, 0.8), fmax=3400)
        y = lp(y, r.uniform(2200, 3600), 1) * r.uniform(0.3, 1.0)
        out += pan(y, r.uniform(-0.85, 0.85))
    if early:
        for k in range(4):
            h = G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18))
            place(out, pan(lp(h, 3000, 1) * 0.5, r.uniform(-0.8, 0.8)), r.uniform(0.2, 1.6))
    return fades(out, 0.25, 0.8)


def _whoas(r):
    out = np.zeros((2, ns(0.75)))
    for v in range(9):
        w = G.whoa(r, dur=r.uniform(0.35, 0.5))
        place(out, pan(w * r.uniform(0.4, 1.0), r.uniform(-0.8, 0.8)), r.uniform(0.0, 0.18))
    return out


def _groans(r, parts):
    out = np.zeros((2, ns(0.9)))
    for tm, kd, g in parts:
        o = G.oof(r, kd, base=r.uniform(90, 125), scale=r.uniform(0.95, 1.05))
        place(out, pan(o * g, r.uniform(-0.6, 0.6)), tm)
    return out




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
    valley = make_ir(1.1, 77, pre=0.01, hf=1.6, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.55 * convolve_st(send, valley)
    out = hp(out, 25, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
