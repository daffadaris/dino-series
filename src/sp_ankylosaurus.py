import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))  # src/
ROOT = _os.path.dirname(HERE)                          # repository root
"""Ankylosaurus magniventris for the dinosaur series (RESEARCH_GUIDE.md, references/ankylosaurus/blueprint.md).
Building SPEC has no side effects; run as a script to write the SVG and GSAP page.

Built skeleton first, in metres, as a composite 7 m adult (the guide's 6-7 m typical; Arbour and Mallon 2017 give
6.02-7.95 m for AMNH 5214 with missing parts restored). No complete skeleton exists: AMNH 5895 informs the body and
cervical half-rings, AMNH 5214 the skull and club, CMN 8880 the large skull. Guide targets: skull 0.8 m (12%),
neck about 0.6 m (9%), torso 2.6 m (37%), tail 2.6 m with the club (37%), hip height 1.35 m (19%), forelimb about
85% of the hindlimb. Low, very wide body on short columnar legs; broad low skull with pyramidal squamosal and jugal
horns, a wide beak and side-facing nostrils; two cervical half-rings; low keeled osteoderms, sparse larger ones,
no spike field; stiff tail handle and a low broad club (AMNH 5214 knob about 60 cm long, 49 cm wide, 19 cm high:
bone PRESERVED, its soft-tissue outline RECONSTRUCTED). Feet: three visible blunt-hoofed toes per foot in this
three-quarter view (the full digit count is UNVERIFIED for Ankylosaurus itself). Colour artistic."""
import sys, math
sys.path.insert(0, HERE)
import dinokit as K
from dinokit import SKIN, OL, D, CLAW, IVORY, path, stroke, line, piv, dots

C = "ank"
LOOK = K.Look(C, skin="#8C6F48", belly="#DED0AA", accent="#BFA674")   # earthy brown, bone-coloured osteoderms: artistic
BONE = LOOK.accent
S = 124                                  # drawing units per metre
F = K.Frame(473, 514, S)                 # x 0 = hip socket, y 0 = ground
FAR = (0.18, 0.06)                       # three-quarter view: far-side limbs sit forward and higher

def part(pts, **kw): return K.rig_part(LOOK, pts, **kw)
def m(ps, off=(0, 0)): return F.pts([(x + off[0], y + off[1]) for x, y in ps])
def rot(ps, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return [(x * c - y * s, x * s + y * c) for x, y in ps]
def shift(ps, o): return [(x + o[0], y + o[1]) for x, y in ps]
def margin(x, pts):
    """y of a profile line at x, from (x, y) points"""
    pts = sorted(pts)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 <= x <= x1: return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pts[0][1] if x < pts[0][0] else pts[-1][1]

# ------------------------------------------------------------------ skeleton (metres): joint centres
HIP, KNEE, ANKLE = (0, 1.3), (0.1, 0.7), (0.06, 0.2)
SHOULDER, ELBOW, WRIST = (1.95, 1.1), (2.01, 0.66), (2.01, 0.2)

# ------------------------------------------------------------------ hind limbs: thigh > shin > foot > three hoofed toes (short, columnar)
THIGH = [(0.3, 1.42), (0.36, 1.09), (0.29, 0.8), (0.18, 0.64), (-0.06, 0.62), (-0.22, 0.84), (-0.28, 1.12), (-0.25, 1.42), (0.04, 1.5)]
SHIN = [(0.29, 0.77), (0.25, 0.42), (0.19, 0.18), (-0.07, 0.16), (-0.15, 0.35), (-0.13, 0.74), (0.08, 0.81)]
FOOT = [(-0.12, 0.26), (0.12, 0.26), (0.23, 0.15), (0.29, 0.06), (0.25, 0.0), (-0.13, 0.0), (-0.18, 0.1)]
HIND_TOES = [((0.13, 0.05), 0.14), ((0.16, 0.025), 0.17), ((0.19, 0.0), 0.19)]
UPPER_ARM = [(1.7, 1.38), (2.2, 1.38), (2.25, 1.0), (2.16, 0.68), (2.0, 0.6), (1.82, 0.71), (1.73, 1.05)]
FOREARM = [(2.19, 0.72), (2.17, 0.37), (2.15, 0.19), (1.88, 0.17), (1.86, 0.38), (1.84, 0.69), (2.01, 0.78)]
HAND = [(1.87, 0.26), (2.16, 0.26), (2.22, 0.13), (2.24, 0.04), (2.2, 0.0), (1.84, 0.0), (1.85, 0.13)]
FRONT_TOES = [((2.11, 0.06), 0.13), ((2.15, 0.03), 0.15), ((2.18, 0.0), 0.17)]

def toes(side, specs, far, o, kind="toe", h=0.075):
    """short toes, each its own group, with blunt hoof-like unguals"""
    out = ""
    for i, ((bx, by), ln) in enumerate(specs):
        toe = [(bx, by + h), (bx + ln * 0.7, by + h * 0.92), (bx + ln, by + h * 0.4), (bx + ln * 0.96, by), (bx, by)]
        hoof = [(bx + ln * 0.62, by + h * 0.95), (bx + ln * 0.92, by + h * 0.8), (bx + ln * 1.08, by + h * 0.3), (bx + ln * 1.04, by), (bx + ln * 0.62, by)]
        out += piv(f"{kind}-{side}-{len(specs) - i}", f"{C}-{kind}", *F(bx + o[0], by + o[1]),
                   part(m(toe, o), skip=(4,), far=far, tex=False) + path(K.smooth(m(hoof, o))[0], CLAW, 0.85 if far else None))
    return out

def hind_leg(side):
    far = side == "far"; o = FAR if far else (0, 0)
    foot = piv(f"foot-{side}", f"{C}-foot", *F(ANKLE[0] + o[0], ANKLE[1] + o[1]), part(m(FOOT, o), far=far, tex=False) + toes(side, HIND_TOES, far, o, h=0.08))
    shin = piv(f"shin-{side}", f"{C}-shin", *F(KNEE[0] + o[0], KNEE[1] + o[1]), foot + part(m(SHIN, o), far=far))
    thigh = f'<g id="thigh-{side}" class="{C}-thigh">' + part(m(THIGH, o), skip=tuple(range(9)), far=far) + "</g>"   # inside the body outline
    return piv(f"leg-{side}", f"{C}-leg", *F(HIP[0] + o[0], HIP[1] + o[1]), shin + thigh)

def foreleg(side):
    far = side == "far"; o = FAR if far else (0, 0)
    digits = f'<g id="digits-{side}" class="{C}-digits">{toes(side, FRONT_TOES, far, o, kind="finger", h=0.085)}</g>'
    hand = piv(f"hand-{side}", f"{C}-hand", *F(WRIST[0] + o[0], WRIST[1] + o[1]), part(m(HAND, o), far=far, tex=False) + digits)
    forearm = piv(f"forearm-{side}", f"{C}-forearm", *F(ELBOW[0] + o[0], ELBOW[1] + o[1]), part(m(FOREARM, o), far=far) + hand)
    upper = f'<g id="upper-arm-{side}" class="{C}-upper-arm">' + part(m(UPPER_ARM, o), skip=tuple(range(7)), far=far) + "</g>"
    return piv(f"foreleg-{side}", f"{C}-foreleg", *F(SHOULDER[0] + o[0], SHOULDER[1] + o[1]), forearm + upper)

# ------------------------------------------------------------------ osteoderms: low keeled ovals, the larger ones over shoulders and hips
def osteoderm(c, w, h, ang=0, far=False):
    """keeled oval osteoderm centred at c (drawing units), w x h metres, tilted ang degrees"""
    pts = [(c[0] + p[0] * S, c[1] - p[1] * S) for p in rot([(w / 2 * math.cos(t), h / 2 * math.sin(t)) for t in [k * math.pi / 5 for k in range(10)]], ang)]
    fill = K.smooth(pts)[0]
    a, b = [(c[0] + p[0] * S, c[1] - p[1] * S) for p in rot([(-w * 0.32, h * 0.05), (w * 0.32, h * 0.12)], ang)]
    return (path(fill, BONE) + path(fill, LOOK.url("shade")) + (path(fill, D, 0.3) if far else "")
            + line(f"M{K._f(a)} L{K._f(b)}", 0.35, 2) + stroke(fill, 2.2))

# ------------------------------------------------------------------ torso: very wide, low barrel
BACK = [(-0.6, 1.4), (-0.3, 1.58), (0.3, 1.72), (0.9, 1.75), (1.5, 1.68), (2.0, 1.52), (2.25, 1.38)]
BARREL = BACK + [(2.42, 1.15), (2.35, 0.82), (2.0, 0.55), (1.3, 0.47), (0.6, 0.48), (0.0, 0.58), (-0.45, 0.82), (-0.7, 1.12)]
BELLY = [(2.35, 0.82), (2.0, 0.55), (1.3, 0.47), (0.6, 0.48), (0.0, 0.58), (0.05, 0.7), (0.6, 0.62), (1.3, 0.62), (2.0, 0.7), (2.33, 0.95)]
CHEST = [(1.3, 1.71), (1.7, 1.63), (2.0, 1.52), (2.25, 1.38), (2.42, 1.15), (2.35, 0.82), (2.0, 0.55), (1.4, 0.48), (1.25, 1.1)]
PELVIS = [(-0.3, 1.58), (0.3, 1.72), (0.75, 1.74), (0.85, 1.1), (0.6, 0.48), (0.0, 0.58), (-0.45, 0.82), (-0.7, 1.12), (-0.6, 1.4)]

def inset(ps, c=(0.9, 1.1), d=0.04):
    """pull a piece a hair inside the body outline so its curve never pokes past it"""
    return [(x + (c[0] - x) * d / max(math.dist((x, y), c), 1e-6), y + (c[1] - y) * d / max(math.dist((x, y), c), 1e-6)) for x, y in ps]

def armour(gid, xs, rows, size, seed):
    """one armour region: rows of osteoderms below the back line at the given x positions (metres)"""
    out = ""
    for r, (drop, scale) in enumerate(rows):
        for j, x in enumerate(xs):
            xo = x + (0.11 if r % 2 else 0) + 0.03 * math.sin(seed + 3 * j + r)          # staggered, slightly irregular
            y0, y1 = margin(xo - 0.05, BACK), margin(xo + 0.05, BACK)
            tilt = math.degrees(math.atan2(y1 - y0, 0.1)) - r * 8
            out += osteoderm(F(xo, (y0 + y1) / 2 - drop), size[0] * scale, size[1] * scale, tilt)
    return f'<g id="{gid}" class="{C}-armour">{out}</g>'

ARMOUR = (armour("armour-hip", [-0.35, -0.05, 0.25, 0.55], [(0.08, 1.0), (0.3, 0.9), (0.55, 0.75)], (0.24, 0.12), 1)
          + armour("armour-back", [0.85, 1.12], [(0.07, 0.85), (0.28, 0.8), (0.5, 0.7)], (0.22, 0.11), 2)
          + armour("armour-shoulder", [1.4, 1.7, 1.98], [(0.07, 1.0), (0.3, 0.9), (0.55, 0.8)], (0.26, 0.13), 3)
          + armour("armour-flank", [-0.2, 0.3, 0.8, 1.3, 1.8], [(0.85, 0.55)], (0.24, 0.12), 4))   # low row along the flank

body_poly = m([(-0.4, 1.4), (0.9, 1.6), (2.1, 1.3), (2.1, 0.7), (0.9, 0.6), (-0.3, 0.9)])
BODY = piv("body", f"{C}-body", *F(0.9, 0.5), (
    f'<g id="abdomen" class="{C}-abdomen">' + part(m(BARREL), skip=(0, 6, 7, 14, 15), belly=K.smooth(m(BELLY))[0],
                                                   layers=dots(body_poly, 90, 1.5, 2.6, 0.1, seed=29)) + "</g>"
    + f'<g id="pelvis" class="{C}-pelvis">' + part(m(inset(PELVIS)), skip=tuple(range(len(PELVIS)))) + "</g>"
    + f'<g id="chest" class="{C}-chest">' + part(m(inset(CHEST)), skip=tuple(range(len(CHEST)))) + "</g>"
    + ARMOUR))

# ------------------------------------------------------------------ tail: muscular base, stiff handle, rigid club
TAIL_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in
                      [(0.0, 1.32, 0.82), (-0.8, 1.26, 0.58), (-1.6, 1.12, 0.38), (-2.3, 1.0, 0.26), (-2.72, 0.95, 0.22)]])
def tail_armour(k, s0, s1):
    """paired keeled osteoderms along the top and side of each tail segment"""
    out = ""
    for q in range(3):
        x, y, tx, ty, d = TAIL_SPINE.at(s0 + (s1 - s0) * (q + 0.5) / 3); nx, ny = -ty, tx
        if ny > 0: nx, ny = -nx, -ny
        ang = math.degrees(math.atan2(-ty, tx))
        size = max(0.1, d / S * 0.32)
        out += osteoderm((x + nx * d * 0.36, y + ny * d * 0.36), size * 1.5, size * 0.75, ang)
        out += osteoderm((x - nx * d * 0.05, y - ny * d * 0.05), size * 1.3, size * 0.65, ang)
    return out
CLUB_AT = (-2.72, 0.95)
CLUB = [(0.05, 0.08), (-0.12, 0.15), (-0.35, 0.16), (-0.55, 0.1), (-0.64, 0.0), (-0.56, -0.1), (-0.35, -0.15), (-0.12, -0.14), (0.05, -0.08)]
def club():
    cx, cy = F(*CLUB_AT)
    pts = [(cx + x * S, cy - y * S) for x, y in CLUB]
    fill, out = K.smooth(pts)
    knob = lambda c, w, h: osteoderm((cx + c[0] * S, cy - c[1] * S), w, h)
    return (f'<g transform="translate({cx:.1f} {cy:.1f})"><g id="club" class="{C}-club"><g transform="translate({-cx:.1f} {-cy:.1f})">'
            + path(fill, BONE) + path(fill, LOOK.url("shade")) + path(fill, LOOK.url("light")) + stroke(out, 3)
            + knob((-0.24, 0.02), 0.34, 0.2) + knob((-0.5, -0.01), 0.18, 0.14)                     # the big lateral knobs and the terminal one
            + "</g></g></g>")
TAIL = K.segmented(LOOK, TAIL_SPINE, [0, 0.33, 0.7, 1.0], ["tail", "tail-2", "tail-3"], 0.3 * S, [3, 3, 2],
                   tip_cap=0.3, joint_cap=0.5, tight_joints=True, tuck_overlap=True, joint_line=0, layers=tail_armour, end=club())

# ------------------------------------------------------------------ head: broad low skull, horns, wide beak, side-facing nostril
HF = K.Frame(0, 0, S)
SKULL = [(-0.08, 0.02), (-0.12, 0.15), (-0.08, 0.28), (0.2, 0.34), (0.5, 0.31), (0.68, 0.24), (0.78, 0.13), (0.8, 0.03),
         (0.72, -0.02), (0.45, -0.02), (0.2, -0.02), (0.0, -0.01)]
SQUAMOSAL_HORN = [(-0.06, 0.2), (-0.26, 0.29), (-0.04, 0.33)]
JUGAL_HORN = [(0.0, 0.05), (-0.1, -0.13), (0.14, 0.02)]
CAPUT = [(0.08, 0.31, 0.16, 0.07), (0.3, 0.32, 0.18, 0.07), (0.5, 0.29, 0.15, 0.06)]   # low cranial armour tiles (x, y, w, h)
BEAK_UP = [(0.72, 0.06), (0.8, 0.04), (0.82, -0.02), (0.74, -0.04), (0.68, -0.01)]
MANDIBLE = [(-0.07, 0.03), (0.3, 0.0), (0.68, -0.01), (0.75, -0.05), (0.6, -0.11), (0.2, -0.12), (-0.05, -0.08)]
BEAK_LO = [(0.66, -0.02), (0.76, -0.04), (0.72, -0.09), (0.64, -0.08)]
JAW_HINGE, HEAD_JOINT = (0.0, 0.0), (-0.06, 0.14)
EYE_NEAR, EYE_FAR = (0.24, 0.17), (0.28, 0.13)

def horn(gid, pts, far=False):
    fill, out = K.smooth(HF.pts(pts))
    return (f'<g id="{gid}" class="{C}-horn">' + path(fill, BONE) + path(fill, LOOK.url("shade")) + (path(fill, D, 0.3) if far else "")
            + stroke(out, 2.4) + "</g>")

ex, ey = HF(*EYE_NEAR)
SKULL_G = (f'<g id="skull" class="{C}-skull">'
           + horn("horn-squamosal-far", shift(SQUAMOSAL_HORN, (0.05, 0.03)), far=True)
           + f'<g id="eye-far" class="{C}-eye-far">{K.eye(*HF(*EYE_FAR), f"{C}-eyelid", r=3.2)}</g>'
           + part(HF.pts(SKULL), light=True, skip=(11,))
           + f'<g id="upper-jaw" class="{C}-upper-jaw">'
           + path(K.smooth(HF.pts([(0.6, 0.18), (0.7, 0.17), (0.72, 0.1), (0.64, 0.08), (0.58, 0.12)]))[0], D, 0.55)   # side-facing nostril
           + path(K.smooth(HF.pts([(0.56, 0.21), (0.73, 0.2), (0.76, 0.14), (0.6, 0.15)]))[0], BONE)                   # roofing scale over it
           + stroke(K.smooth(HF.pts([(0.56, 0.21), (0.73, 0.2), (0.76, 0.14), (0.6, 0.15)]))[0], 1.8)
           + f'<g id="beak-upper" class="{C}-beak">' + part(HF.pts(BEAK_UP), skip=(4,), tex=False).replace(SKIN, "#4A3A30", 1) + "</g>"
           + "</g>"
           + f'<g id="cranial-armour" class="{C}-armour">' + "".join(osteoderm(HF(x, y), w, h, 0) for x, y, w, h in CAPUT) + "</g>"
           + horn("horn-squamosal", SQUAMOSAL_HORN) + horn("horn-jugal", JUGAL_HORN)
           + f'<g id="eye-near" class="{C}-eye">{K.eye(ex, ey, f"{C}-eyelid", r=4.4)}'
           + stroke(f"M{K._f(HF(0.17, 0.215))} Q{K._f(HF(0.24, 0.24))} {K._f(HF(0.32, 0.21))}", 2.4) + "</g>"
           + "</g>")
JAW = piv("jaw", f"{C}-jaw", *HF(*JAW_HINGE),
          path(K.smooth(HF.pts([(-0.04, 0.01), (0.2, 0.04), (0.5, 0.03), (0.66, 0.0), (0.1, -0.03)]))[0], "#4A2226")
          + part(HF.pts(MANDIBLE), skip=(0, 1), belly=K.smooth(HF.pts([(0.05, -0.1), (0.3, -0.11), (0.55, -0.08), (0.3, -0.09)]))[0])
          + f'<g id="beak-lower" class="{C}-beak">' + part(HF.pts(BEAK_LO), skip=(3,), tex=False).replace(SKIN, "#4A3A30", 1) + "</g>")
MOUTH = path(K.smooth(HF.pts([(0.0, 0.02), (0.66, 0.02), (0.68, -0.03), (0.05, -0.04)]))[0], "#4A2226")
HEAD_ANGLE = 8
HEAD_AT = F(2.78, 0.98)
HEAD = (f'<g transform="translate({HEAD_AT[0]:.1f} {HEAD_AT[1]:.1f}) rotate({HEAD_ANGLE})">'
        + piv("head", f"{C}-head", *HF(*HEAD_JOINT), MOUTH + JAW + SKULL_G) + "</g>")

# ------------------------------------------------------------------ neck: short and broad under two cervical half-rings
NECK_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in [(1.9, 1.2, 0.8), (2.35, 1.17, 0.66), (2.7, 1.1, 0.56), (2.88, 1.05, 0.52)]])
def half_rings(k, s0, s1):
    out = ""
    for q, f in enumerate((0.35, 0.75)):
        x, y, tx, ty, d = NECK_SPINE.at(s0 + (s1 - s0) * f); nx, ny = -ty, tx
        if ny > 0: nx, ny = -nx, -ny
        ang = math.degrees(math.atan2(-ty, tx))
        ring = ""
        for j, (o, w) in enumerate(((0.26, 0.22), (0.02, 0.2), (-0.22, 0.16))):    # top, side, lower side of the half-ring
            ring += osteoderm((x + nx * d * o, y + ny * d * o), w, w * 0.5, ang + 90 - j * 12)
        out += f'<g id="armour-cervical-{q + 1}" class="{C}-armour">{ring}</g>'
    return out
NECK = K.segmented(LOOK, NECK_SPINE, [0, 1.0], ["neck"], 0, [2], tip_cap=0.1, end=HEAD, joint_line=0, layers=half_rings)

# ------------------------------------------------------------------ hidden skeletal guide
def _guide():
    bones = f"M{K._f(F(*HIP))} L{K._f(F(*KNEE))} L{K._f(F(*ANKLE))} M{K._f(F(*SHOULDER))} L{K._f(F(*ELBOW))} L{K._f(F(*WRIST))}"
    spines = "".join('<path d="M' + " L".join(K._f(sp.at(sp.length * k / 20)[:2]) for k in range(21)) + '" fill="none" stroke="#3A7BD5" stroke-width="2"></path>'
                     for sp in (TAIL_SPINE, NECK_SPINE))
    joints = "".join(f'<circle cx="{F(*p)[0]}" cy="{F(*p)[1]}" r="4" fill="#E5484D"></circle>' for p in (HIP, KNEE, ANKLE, SHOULDER, ELBOW, WRIST))
    return (f'<g id="skeleton-guide" class="{C}-guide" display="none" pointer-events="none">'
            f'<path d="{bones}" fill="none" stroke="#3A7BD5" stroke-width="3"></path>{spines}{joints}</g>')

FLUSH = f'<g class="{C}-flush" opacity="0"></g>'      # kept for the GSAP selector; the old tail darkening is not drawn
FRAG = piv("act", f"{C}-act", *F(0.9, 0), hind_leg("far") + foreleg("far") + TAIL + NECK + BODY + hind_leg("near") + foreleg("near") + FLUSH + _guide())

# ------------------------------------------------------------------ move: club swing (handle flexes a little; the club is rigid)
ACTION = {
    "tail": [(0, "rotate(0) scaleX(1)"), (0.24, "rotate(3deg) scaleX(0.78)"), (0.4, "rotate(3deg) scaleX(0.78)"),
             (0.5, "rotate(-2deg) scaleX(1.03)"), (0.6, "rotate(-1deg) scaleX(0.86)"), (0.74, "rotate(1deg) scaleX(1.01)"),
             (0.88, "rotate(0) scaleX(0.98)"), (1, "rotate(0) scaleX(1)")],
    "head": [(0, "rotate(0)"), (0.24, "rotate(-3deg)"), (0.5, "rotate(2deg)"), (0.7, "rotate(1deg)"), (1, "rotate(0)")],
    "flush": [(0, "0"), (0.24, "0.3"), (0.4, "0.3"), (0.5, "0"), (1, "0")],
    "act": [(0, "translateX(0)"), (0.48, "translateX(0)"), (0.54, "translateX(-6px)"), (0.68, "translateX(0)"), (1, "translateX(0)")],
}
GSAP = """      .to(parts.tail, { rotation: 3, scaleX: 0.78, duration: 0.4, ease: 'power2.out' }, 0)
      .to(parts.head, { rotation: -3, duration: 0.35, ease: 'power2.out' }, 0)
      .to(document.querySelectorAll('.ank-flush'), { opacity: 0.3, duration: 0.35 }, 0)
      .to(parts.tail, { rotation: -2, scaleX: 1.03, duration: 0.16, ease: 'power3.in' }, 0.64)
      .to(document.querySelectorAll('.ank-flush'), { opacity: 0, duration: 0.16 }, 0.64)
      .to(parts.head, { rotation: 2, duration: 0.2, ease: 'power2.out' }, 0.64)
      .to(parts.act, { x: -6, duration: 0.1, yoyo: true, repeat: 1, ease: 'power1.out' }, 0.8)
      .to(parts.tail, { rotation: 0, scaleX: 1, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, 0.82)
      .to(parts.head, { rotation: 0, duration: 0.5, ease: 'power2.inOut' }, 1.0)"""

IDS = ["act", "body", "chest", "abdomen", "pelvis", "tail", "tail-2", "tail-3", "club", "neck", "head", "skull", "upper-jaw", "jaw",
       "leg-near", "leg-far", "foreleg-near", "foreleg-far"]
_tip = (HEAD_AT[0] + math.cos(math.radians(HEAD_ANGLE)) * 0.8 * S, HEAD_AT[1] + math.sin(math.radians(HEAD_ANGLE)) * 0.8 * S)
MIDLINE = ([F(CLUB_AT[0] - 0.62, CLUB_AT[1])] + [TAIL_SPINE.at(TAIL_SPINE.length * (1 - k / 10))[:2] for k in range(11)] + [F(0.9, 1.1)]
           + [NECK_SPINE.at(NECK_SPINE.length * k / 4)[:2] for k in range(5)] + [_tip])

SPEC = dict(
    code=C, slug="ankylosaurus", board="Ankylosaurus", name="Ankylosaurus", short="Ankylosaurus", look=LOOK,
    viewbox=(1000, 560), frag=FRAG, ids=IDS, action=ACTION, dur=1.6, gsap=GSAP,
    action_label="Make the Ankylosaurus swing its tail club", action_verb="swing its tail club", page_bg="#DCD3BF",
    title="Ankylosaurus", title_px=170, binomial="Ankylosaurus magniventris", subtitle="the fused lizard",
    paragraph="A low, broad plant eater covered in bony armour, with horned corners on its skull and a heavy club of bone at the end of a stiff tail.",
    facts=[("6–8 m", "snout to tail tip"), ("70–66", "million years ago"), ("60 cm", "tail club length")],
    footer="The first skeleton was found in 1906 in the Hell Creek Formation of Montana; others come from Wyoming, Alberta and Saskatchewan.",
    hint="Tap the Ankylosaurus to swing its club", skin_swatches=["#8C6F48", "#7A8450", "#5E7E7A", "#9E6B7B"],
    dino_top=290, midline=MIDLINE, ground=F.g,
)

if __name__ == "__main__":
    K.write_all(SPEC)          # this rework round: svg/ and gsap/ only; poster and rig board follow later
    print("ok")
