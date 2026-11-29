import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))  # src/
ROOT = _os.path.dirname(HERE)                          # repository root
"""Triceratops horridus for the dinosaur series (RESEARCH_GUIDE.md, references/triceratops/blueprint.md).
Building SPEC has no side effects; run as a script to write the SVG and GSAP page.

Built skeleton first, in metres, as an 8.5 m adult (the guide's 7.5-9 m; NHM about 9 m). T. horridus, not T. prorsus.
Proportions follow the adult Horridus mount (Melbourne Museum, P 256878): skull with frill about 2.35 m (28%),
short neck mostly hidden by the frill, torso about 2.9 m (34%), tail about 2.8 m (33%), hip height 2.55 m (30%),
forelimb about 75% of the hindlimb. Short deep snout, hooked beak, two long brow horns and a smaller nasal horn,
large orbit, small epijugal at the back of each cheek, broad swept-back frill with understated marginal knobs.
Heavy forequarters, deep barrel, semi-erect forelimbs with elbows tucked, columnar hindlimbs; three visible
hoof-tipped toes per foot in this three-quarter view (hand five digits, foot four: the rest hidden). Short thick
tail, not a weapon. Large polygonal scales (Horridus skin). Keratin horn sheaths and colour are reconstructed."""
import sys, math
sys.path.insert(0, HERE)
import dinokit as K
from dinokit import SKIN, OL, D, CLAW, path, stroke, line, piv, dots

C = "tri"
LOOK = K.Look(C, skin="#7A8450", belly="#DCCFA6", accent="#C27A48")   # olive with a rust frill band: artistic
HORN, BEAK = "#E6D9BC", "#4A3A30"
S = 102                                  # drawing units per metre
F = K.Frame(427, 514, S)                 # x 0 = hip socket, y 0 = ground
FAR = (0.2, 0.08)                        # three-quarter view: far-side limbs sit forward and higher

def part(pts, **kw): return K.rig_part(LOOK, pts, **kw)
def m(ps, off=(0, 0)): return F.pts([(x + off[0], y + off[1]) for x, y in ps])
def shift(ps, o): return [(x + o[0], y + o[1]) for x, y in ps]
def inset(ps, c=(1.0, 1.9), d=0.05):
    """pull a piece a hair inside the body outline so its curve never pokes past it"""
    return [(x + (c[0] - x) * d / max(math.dist((x, y), c), 1e-6), y + (c[1] - y) * d / max(math.dist((x, y), c), 1e-6)) for x, y in ps]

# ------------------------------------------------------------------ skeleton (metres): joint centres
HIP, KNEE, ANKLE = (0, 2.55), (0.21, 1.38), (0.11, 0.39)
SHOULDER, ELBOW, WRIST = (2.05, 1.85), (2.1, 1.11), (2.16, 0.34)

# ------------------------------------------------------------------ limbs (columnar hind legs, short powerful forelegs)
THIGH = [(0.52, 2.62), (0.62, 2.14), (0.48, 1.59), (0.3, 1.31), (-0.07, 1.28), (-0.34, 1.65), (-0.45, 2.21), (-0.41, 2.62), (0.07, 2.72)]
SHIN = [(0.48, 1.52), (0.41, 0.83), (0.3, 0.39), (-0.07, 0.34), (-0.21, 0.69), (-0.17, 1.45), (0.17, 1.59)]
FOOT = [(-0.17, 0.5), (0.19, 0.5), (0.39, 0.28), (0.5, 0.11), (0.41, 0.0), (-0.19, 0.0), (-0.28, 0.19)]
HIND_TOES = [((0.22, 0.1), 0.25), ((0.28, 0.05), 0.3), ((0.33, 0.0), 0.34)]
UPPER_ARM = [(1.66, 2.31), (2.44, 2.31), (2.51, 1.7), (2.36, 1.16), (2.13, 1.05), (1.85, 1.2), (1.7, 1.77)]
FOREARM = [(2.4, 1.2), (2.36, 0.62), (2.31, 0.34), (1.97, 0.31), (1.94, 0.65), (1.91, 1.16), (2.16, 1.31)]
HAND = [(1.94, 0.43), (2.34, 0.43), (2.44, 0.22), (2.47, 0.06), (2.4, 0.0), (1.9, 0.0), (1.91, 0.22)]
FRONT_TOES = [((2.28, 0.11), 0.2), ((2.34, 0.05), 0.23), ((2.39, 0.0), 0.26)]

def toes(side, specs, far, o, kind="toe", h=0.12):
    """short toes, each its own group, tipped with hoof-like keratin"""
    out = ""
    for i, ((bx, by), ln) in enumerate(specs):
        toe = [(bx, by + h), (bx + ln * 0.7, by + h * 0.92), (bx + ln, by + h * 0.4), (bx + ln * 0.96, by), (bx, by)]
        hoof = [(bx + ln * 0.62, by + h * 0.95), (bx + ln * 0.92, by + h * 0.8), (bx + ln * 1.08, by + h * 0.3), (bx + ln * 1.04, by), (bx + ln * 0.62, by)]
        out += piv(f"{kind}-{side}-{len(specs) - i}", f"{C}-{kind}", *F(bx + o[0], by + o[1]),
                   part(m(toe, o), skip=(4,), far=far, tex=False) + path(K.smooth(m(hoof, o))[0], CLAW, 0.85 if far else None))
    return out

def hind_leg(side):
    far = side == "far"; o = FAR if far else (0, 0)
    foot = piv(f"foot-{side}", f"{C}-foot", *F(ANKLE[0] + o[0], ANKLE[1] + o[1]), part(m(FOOT, o), far=far, tex=False) + toes(side, HIND_TOES, far, o, h=0.13))
    shin = piv(f"shin-{side}", f"{C}-shin", *F(KNEE[0] + o[0], KNEE[1] + o[1]), foot + part(m(SHIN, o), far=far))
    thigh = f'<g id="thigh-{side}" class="{C}-thigh">' + part(m(THIGH, o), skip=tuple(range(9)), far=far) + "</g>"   # inside the body outline: shading only
    return piv(f"leg-{side}", f"{C}-leg", *F(HIP[0] + o[0], HIP[1] + o[1]), shin + thigh)

def foreleg(side):
    far = side == "far"; o = FAR if far else (0, 0)
    digits = f'<g id="digits-{side}" class="{C}-digits">{toes(side, FRONT_TOES, far, o, kind="finger", h=0.13)}</g>'
    hand = piv(f"hand-{side}", f"{C}-hand", *F(WRIST[0] + o[0], WRIST[1] + o[1]), part(m(HAND, o), far=far, tex=False) + digits)
    forearm = piv(f"forearm-{side}", f"{C}-forearm", *F(ELBOW[0] + o[0], ELBOW[1] + o[1]), part(m(FOREARM, o), far=far) + hand)
    upper = f'<g id="upper-arm-{side}" class="{C}-upper-arm">' + part(m(UPPER_ARM, o), skip=tuple(range(7)), far=far) + "</g>"
    return piv(f"foreleg-{side}", f"{C}-foreleg", *F(SHOULDER[0] + o[0], SHOULDER[1] + o[1]), forearm + upper)

# ------------------------------------------------------------------ torso: deep barrel, heavy shoulders
BACK = [(-0.75, 2.35), (-0.4, 2.7), (0.3, 2.88), (1.0, 2.86), (1.7, 2.7), (2.3, 2.5), (2.65, 2.32)]
BARREL = BACK + [(2.8, 1.95), (2.65, 1.35), (2.15, 1.0), (1.3, 0.9), (0.5, 1.0), (0.0, 1.22), (-0.5, 1.62), (-0.8, 2.0)]
BELLY = [(2.65, 1.35), (2.15, 1.0), (1.3, 0.9), (0.5, 1.0), (0.0, 1.22), (0.05, 1.4), (0.5, 1.2), (1.3, 1.1), (2.15, 1.18), (2.6, 1.5)]
CHEST = [(1.3, 2.84), (1.9, 2.66), (2.3, 2.5), (2.65, 2.32), (2.8, 1.95), (2.65, 1.35), (2.15, 1.0), (1.45, 0.9), (1.3, 1.8)]
PELVIS = [(-0.4, 2.7), (0.3, 2.88), (0.8, 2.87), (0.9, 1.9), (0.5, 1.0), (0.0, 1.22), (-0.5, 1.62), (-0.8, 2.0), (-0.75, 2.35)]
BACK_SPINE = K.Spine([(*F(x, y - 0.3), 0.55 * S) for x, y in BACK[1:-1]])
body_poly = m([(-0.5, 2.5), (1.0, 2.7), (2.5, 2.2), (2.5, 1.3), (1.0, 1.0), (-0.3, 1.5)])
BODY = piv("body", f"{C}-body", *F(1.0, 0.9), (
    f'<g id="abdomen" class="{C}-abdomen">' + part(m(BARREL), skip=(0, 6, 7, 14, 15), belly=K.smooth(m(BELLY))[0],
                                                   layers=K.spine_stripes(BACK_SPINE, 0, BACK_SPINE.length, 6) + dots(body_poly, 80, 2.0, 3.4, 0.1, seed=31)) + "</g>"
    + f'<g id="pelvis" class="{C}-pelvis">' + part(m(inset(PELVIS)), skip=tuple(range(len(PELVIS)))) + "</g>"
    + f'<g id="chest" class="{C}-chest">' + part(m(inset(CHEST)), skip=tuple(range(len(CHEST)))) + "</g>"))

# ------------------------------------------------------------------ tail: short, thick at the base, tapering (not a weapon)
TAIL_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in
                      [(0.0, 2.42, 1.1), (-1.0, 2.25, 0.78), (-2.0, 1.92, 0.48), (-2.9, 1.58, 0.24), (-3.5, 1.38, 0.04)]])
TAIL = K.segmented(LOOK, TAIL_SPINE, [0, 0.4, 0.72, 1.0], ["tail", "tail-2", "tail-3"], 0.3 * S, [3, 3, 2],
                   tip_cap=0.4, joint_cap=0.5, tight_joints=True, tuck_overlap=True, joint_line=0)

# ------------------------------------------------------------------ head: face, frill, horns, beaks; everything rides on the skull
HEAD_SCALE = 1.12                         # skull with frill about 2.65 m (31% of length)
HF = K.Frame(0, 0, S * HEAD_SCALE)
FACE = [(-0.15, 0.02), (-0.12, 0.42), (0.1, 0.68), (0.38, 0.8), (0.75, 0.66), (1.05, 0.5), (1.32, 0.36), (1.45, 0.2),
        (1.42, 0.02), (1.0, -0.04), (0.5, -0.04), (0.1, -0.03)]
FRILL = [(0.32, 0.82), (0.25, 1.08), (0.02, 1.32), (-0.3, 1.5), (-0.62, 1.48), (-0.82, 1.25), (-0.86, 0.9), (-0.7, 0.5), (-0.42, 0.18), (-0.15, 0.1)]
BROW_HORN = [(0.28, 0.72), (0.48, 0.94), (0.82, 1.22), (1.18, 1.43), (1.04, 1.25), (0.72, 0.98), (0.54, 0.74)]
NASAL_HORN = [(1.08, 0.48), (1.2, 0.66), (1.28, 0.42)]
EPIJUGAL = [(-0.02, 0.06), (-0.12, -0.12), (0.14, 0.03)]
BEAK_UP = [(1.3, 0.34), (1.5, 0.16), (1.57, -0.05), (1.47, -0.1), (1.36, -0.02)]
MANDIBLE = [(-0.12, 0.03), (0.5, -0.02), (1.1, -0.05), (1.36, -0.08), (1.3, -0.2), (0.85, -0.3), (0.25, -0.3), (-0.08, -0.18)]
BEAK_LO = [(1.32, -0.06), (1.46, -0.1), (1.38, -0.22), (1.28, -0.2)]
JAW_HINGE, HEAD_JOINT = (0.0, 0.0), (-0.2, 0.32)
EYE_NEAR, EYE_FAR = (0.38, 0.6), (0.44, 0.55)

def horny(gid, pts, colour=HORN, far=False, cls="horn"):
    fill, out = K.smooth(HF.pts(pts))
    return (f'<g id="{gid}" class="{C}-{cls}">' + path(fill, colour) + path(fill, LOOK.url("shade")) + (path(fill, D, 0.32) if far else "")
            + stroke(out, 2.6) + "</g>")

def frill():
    fill, out = K.smooth(HF.pts(FRILL), skip=(9,))
    band = K.smooth(HF.pts([(0.2, 1.06), (0.0, 1.24), (-0.3, 1.38), (-0.58, 1.36), (-0.74, 1.18), (-0.76, 0.9), (-0.62, 0.56),
                             (-0.5, 0.62), (-0.6, 0.9), (-0.58, 1.12), (-0.46, 1.24), (-0.26, 1.24), (-0.02, 1.1), (0.14, 0.96)]))[0]
    knobs = ""
    for i in range(1, 8):                                   # understated marginal knobs (epoccipitals) along the rim
        a, b = FRILL[i], FRILL[i + 1]; c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        cx, cy = HF(*c); knobs += f'<circle cx="{cx}" cy="{cy}" r="4.5" fill="{SKIN}"></circle><circle cx="{cx}" cy="{cy}" r="4.5" fill="none" stroke="{OL}" stroke-width="2"></circle>'
    return (f'<g id="frill" class="{C}-frill">' + knobs + path(fill, SKIN) + path(band, LOOK.accent, 0.5)
            + path(fill, LOOK.url("scales"), 0.2) + path(fill, LOOK.url("shade")) + path(fill, LOOK.url("light")) + stroke(out) + "</g>")

ex, ey = HF(*EYE_NEAR)
SKULL_G = (f'<g id="skull" class="{C}-skull">'
           + frill()
           + horny("horn-brow-far", shift(BROW_HORN, (0.08, 0.05)), far=True)
           + f'<g id="eye-far" class="{C}-eye-far">{K.eye(*HF(*EYE_FAR), f"{C}-eyelid", r=3.6)}</g>'
           + part(HF.pts(FACE), light=True, skip=(11,))
           + f'<g id="upper-jaw" class="{C}-upper-jaw">'
           + path(K.smooth(HF.pts([(1.12, 0.3), (1.25, 0.3), (1.28, 0.2), (1.15, 0.18)]))[0], OL, 0.55)   # nostril
           + horny("beak-upper", BEAK_UP, BEAK, cls="beak") + "</g>"
           + horny("horn-nasal", NASAL_HORN) + horny("epijugal", EPIJUGAL)
           + line(f"M{K._f(HF(0.05, 0.3))} Q{K._f(HF(0.25, 0.2))} {K._f(HF(0.2, 0.02))}", 0.16, 2)   # cheek crease
           + f'<g id="eye-near" class="{C}-eye">{K.eye(ex, ey, f"{C}-eyelid", r=5)}'
           + stroke(f"M{K._f(HF(0.28, 0.66))} Q{K._f(HF(0.38, 0.7))} {K._f(HF(0.48, 0.64))}", 2.4) + "</g>"
           + horny("horn-brow", BROW_HORN)
           + "</g>")
JAW = piv("jaw", f"{C}-jaw", *HF(*JAW_HINGE),
          path(K.smooth(HF.pts([(-0.05, 0.0), (0.4, 0.06), (1.0, 0.04), (1.3, -0.04), (0.2, -0.06)]))[0], "#4A2226")
          + part(HF.pts(MANDIBLE), skip=(0, 1), belly=K.smooth(HF.pts([(0.1, -0.27), (0.6, -0.28), (1.1, -0.18), (0.6, -0.22)]))[0])
          + horny("beak-lower", BEAK_LO, BEAK, cls="beak"))
MOUTH = path(K.smooth(HF.pts([(0.0, 0.02), (1.3, 0.0), (1.32, -0.06), (0.05, -0.05)]))[0], "#4A2226")
HEAD_ANGLE = 8
HEAD_AT = F(3.0, 1.62)
HEAD = (f'<g transform="translate({HEAD_AT[0]:.1f} {HEAD_AT[1]:.1f}) rotate({HEAD_ANGLE})">'
        + piv("head", f"{C}-head", *HF(*HEAD_JOINT), MOUTH + JAW + SKULL_G) + "</g>")

# ------------------------------------------------------------------ neck: short, strong, mostly behind the frill
NECK_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in [(2.2, 2.05, 1.2), (2.7, 2.0, 1.0), (3.0, 1.9, 0.9)]])
NECK = K.segmented(LOOK, NECK_SPINE, [0, 1.0], ["neck"], 0, [2], tip_cap=0.1, end=HEAD, joint_line=0)

# ------------------------------------------------------------------ hidden skeletal guide
def _guide():
    bones = f"M{K._f(F(*HIP))} L{K._f(F(*KNEE))} L{K._f(F(*ANKLE))} M{K._f(F(*SHOULDER))} L{K._f(F(*ELBOW))} L{K._f(F(*WRIST))}"
    spines = "".join('<path d="M' + " L".join(K._f(sp.at(sp.length * k / 20)[:2]) for k in range(21)) + '" fill="none" stroke="#3A7BD5" stroke-width="2"></path>'
                     for sp in (TAIL_SPINE, NECK_SPINE))
    joints = "".join(f'<circle cx="{F(*p)[0]}" cy="{F(*p)[1]}" r="4" fill="#E5484D"></circle>' for p in (HIP, KNEE, ANKLE, SHOULDER, ELBOW, WRIST))
    return (f'<g id="skeleton-guide" class="{C}-guide" display="none" pointer-events="none">'
            f'<path d="{bones}" fill="none" stroke="#3A7BD5" stroke-width="3"></path>{spines}{joints}</g>')

FRAG = piv("act", f"{C}-act", *F(1.0, 0), hind_leg("far") + foreleg("far") + TAIL + NECK + BODY + hind_leg("near") + foreleg("near") + _guide())

# ------------------------------------------------------------------ move: charge (crouch, lunge with the horns, settle)
ACTION = {
    "act": [(0, "translate(0px, 0px)"), (0.2, "translate(-8px, 2px)"), (0.44, "translate(22px, 5px)"), (0.68, "translate(24px, 4px)"), (1, "translate(0px, 0px)")],
    "body": [(0, "rotate(0deg) scale(1, 1)"), (0.2, "rotate(-2.2deg) scale(0.99, 1.015)"), (0.44, "rotate(2.8deg) scale(1.015, 0.99)"), (0.68, "rotate(2.2deg) scale(1.01, 0.995)"), (1, "rotate(0deg) scale(1, 1)")],
    "head": [(0, "rotate(0deg)"), (0.2, "rotate(-8deg)"), (0.44, "rotate(15deg)"), (0.6, "rotate(12deg)"), (0.72, "rotate(14deg)"), (1, "rotate(0deg)")],
    "jaw": [(0, "rotate(0deg)"), (0.18, "rotate(10deg)"), (0.34, "rotate(2deg)"), (0.46, "rotate(0deg)"), (1, "rotate(0deg)")],
    "tail": [(0, "rotate(0deg)"), (0.2, "rotate(-4deg)"), (0.44, "rotate(7deg)"), (0.7, "rotate(5deg)"), (1, "rotate(0deg)")],
    "foreleg-near": [(0, "rotate(0deg)"), (0.2, "rotate(7deg)"), (0.44, "rotate(-13deg)"), (0.68, "rotate(-11deg)"), (1, "rotate(0deg)")],
    "foreleg-far": [(0, "rotate(0deg)"), (0.2, "rotate(-5deg)"), (0.44, "rotate(11deg)"), (0.68, "rotate(9deg)"), (1, "rotate(0deg)")],
    "leg-near": [(0, "rotate(0deg)"), (0.2, "rotate(6deg)"), (0.44, "rotate(13deg)"), (0.68, "rotate(10deg)"), (1, "rotate(0deg)")],
    "leg-far": [(0, "rotate(0deg)"), (0.2, "rotate(-4deg)"), (0.44, "rotate(-11deg)"), (0.68, "rotate(-9deg)"), (1, "rotate(0deg)")],
}
GSAP = """      .to(parts.act, { x: -8, y: 2, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.body, { rotation: -2.2, scaleX: 0.99, scaleY: 1.015, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.head, { rotation: -8, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.jaw, { rotation: 10, duration: 0.28, ease: 'power2.out' }, 0)
      .to(parts.tail, { rotation: -4, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.foreleg_near, { rotation: 7, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.foreleg_far, { rotation: -5, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.leg_near, { rotation: 6, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.leg_far, { rotation: -4, duration: 0.32, ease: 'power2.out' }, 0)
      .to(parts.act, { x: 22, y: 5, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.body, { rotation: 2.8, scaleX: 1.015, scaleY: 0.99, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.head, { rotation: 15, duration: 0.38, ease: 'back.out(2)' }, 0.32)
      .to(parts.jaw, { rotation: 0, duration: 0.26, ease: 'power2.in' }, 0.32)
      .to(parts.tail, { rotation: 7, duration: 0.38, ease: 'power2.out' }, 0.32)
      .to(parts.foreleg_near, { rotation: -13, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.foreleg_far, { rotation: 11, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.leg_near, { rotation: 13, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.leg_far, { rotation: -11, duration: 0.38, ease: 'power3.in' }, 0.32)
      .to(parts.head, { rotation: 12, duration: 0.22, ease: 'sine.inOut' }, 0.95)
      .to(parts.act, { x: 0, y: 0, duration: 0.48, ease: 'power2.inOut' }, 1.1)
      .to(parts.body, { rotation: 0, scaleX: 1, scaleY: 1, duration: 0.48, ease: 'power2.inOut' }, 1.1)
      .to(parts.head, { rotation: 0, duration: 0.42, ease: 'power2.inOut' }, 1.18)
      .to(parts.tail, { rotation: 0, duration: 0.48, ease: 'power2.inOut' }, 1.1)
      .to([parts.foreleg_near, parts.foreleg_far, parts.leg_near, parts.leg_far], { rotation: 0, duration: 0.48, ease: 'power2.inOut' }, 1.1)"""

IDS = ["act", "body", "chest", "abdomen", "pelvis", "tail", "tail-2", "tail-3", "neck", "head", "skull", "frill", "upper-jaw", "jaw",
       "leg-near", "leg-far", "foreleg-near", "foreleg-far"]
_tip = (HEAD_AT[0] + math.cos(math.radians(HEAD_ANGLE)) * 1.55 * HEAD_SCALE * S, HEAD_AT[1] + math.sin(math.radians(HEAD_ANGLE)) * 1.55 * HEAD_SCALE * S)
MIDLINE = ([TAIL_SPINE.at(TAIL_SPINE.length * (1 - k / 10))[:2] for k in range(11)] + [F(1.0, 1.9)]
           + [NECK_SPINE.at(NECK_SPINE.length * k / 4)[:2] for k in range(5)] + [_tip])

SPEC = dict(
    code=C, slug="triceratops", board="Triceratops", name="Triceratops", short="Triceratops", look=LOOK,
    viewbox=(1000, 560), frag=FRAG, ids=IDS, action=ACTION, dur=1.6, gsap=GSAP,
    action_label="Make the Triceratops charge", action_verb="make it charge", page_bg="#CFD9C4",
    title="Triceratops", title_px=190, binomial="Triceratops horridus", subtitle="the three-horned face",
    paragraph="A tank-built plant eater whose head could reach a third of its body length, with a bony frill and three horns. It shared its world with T. rex.",
    facts=[("8–9 m", "snout to tail tip"), ("68–66", "million years ago"), ("1 m", "brow horn length")],
    footer="Fossils are common in the Hell Creek Formation of Montana, Wyoming and the Dakotas, the same rocks that hold T. rex.",
    hint="Tap the Triceratops to make it charge",
    skin_swatches=["#7A8450", "#9E6B7B", "#5E7E7A", "#8A6A3E"], dino_top=130, midline=MIDLINE, ground=F.g,
)

if __name__ == "__main__":
    K.write_all(SPEC)          # this rework round: svg/ and gsap/ only; poster and rig board follow later
    print("ok")
