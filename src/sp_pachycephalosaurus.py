import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))  # src/
ROOT = _os.path.dirname(HERE)                          # repository root
"""Pachycephalosaurus wyomingensis for the dinosaur series (RESEARCH_GUIDE.md, references/pachycephalosaurus/blueprint.md).
Building SPEC has no side effects; run as a script to write the SVG and GSAP page.

Built skeleton first, in metres, as a 4.5 m adult (the guide's 4-4.5 m, decided 2026-11-29; the NHM gives 3.0 m). Guide targets: skull 0.7 m (15.5%), neck about 0.5 m (11%), torso 1.6 m (35%), tail 1.8 m (40%),
hip height 1.4 m, forelimb about 40% of the hindlimb. Only the skull is well known: the body is reconstructed from
Stegoceras validum (UALVP 2) and Homalocephale. Adult skull: thick rounded bony frontoparietal dome (about 22 cm
above the skull roof here; up to about 25 cm of bone), low rounded nodes along the rear (squamosal) margin and on
the snout, large orbit, beak, small leaf-shaped cheek teeth. Short strong neck, compact torso, broad pelvis,
strong hindlimbs with three main toes and a small first toe, short arms with small hands, a fairly long tail
stiffened by ossified tendons. Small pebbly scales, no feathers assumed. Colour and dome tint are artistic."""
import sys, math
sys.path.insert(0, HERE)
import dinokit as K
from dinokit import SKIN, OL, D, CLAW, IVORY, path, stroke, line, piv, dots

C = "pch"
LOOK = K.Look(C, skin="#8A6A52", belly="#E6D6B2", accent="#D9C69C")   # warm sandstone and muted brown: artistic
BONE = "#D9C69C"                         # dome and nodes: artistic tint
S = 190                                  # drawing units per metre
F = K.Frame(497, 514, S)                 # x 0 = hip socket, y 0 = ground
FAR_LEG, FAR_ARM = (0.2, 0.06), (0.03, 0.04)   # three-quarter view: far-side limbs sit forward and higher

def part(pts, **kw): return K.rig_part(LOOK, pts, **kw)
def m(ps, off=(0, 0)): return F.pts([(x + off[0], y + off[1]) for x, y in ps])
def rot(ps, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return [(x * c - y * s, x * s + y * c) for x, y in ps]
def shift(ps, o): return [(x + o[0], y + o[1]) for x, y in ps]
def rot_about(ps, c, deg): return shift(rot(shift(ps, (-c[0], -c[1])), deg), c)

# ------------------------------------------------------------------ skeleton (metres): joint centres
HIP, KNEE, ANKLE = (0, 1.4), (0.2, 0.82), (0.02, 0.33)
SHOULDER, ELBOW, WRIST = (0.98, 1.3), (1.03, 1.08), (1.16, 0.96)

# ------------------------------------------------------------------ hind limbs: thigh > shin > foot > toes
THIGH = [(0.41, 1.54), (0.46, 1.26), (0.37, 0.97), (0.28, 0.76), (0.13, 0.7), (0.0, 0.8), (-0.2, 1.08), (-0.36, 1.36), (-0.38, 1.54), (0.0, 1.6)]
SHIN = [(0.38, 0.93), (0.27, 0.54), (0.14, 0.35), (0.0, 0.27), (-0.12, 0.36), (0.02, 0.63), (0.09, 0.95)]
FOOT = [(-0.09, 0.41), (0.1, 0.4), (0.24, 0.16), (0.31, 0.07), (0.25, 0.0), (0.05, 0.0), (-0.12, 0.27)]
TOES = [((0.1, 0.1), 0.2, 0.08), ((0.16, 0.045), 0.25, 0.085), ((0.22, 0.0), 0.29, 0.09)]   # back to front: (base, length, depth)
HALLUX = [(-0.05, 0.28), (-0.14, 0.25), (-0.18, 0.2), (-0.14, 0.18), (-0.05, 0.21)]       # small first toe, raised off the ground

def toes(side, far, o):
    out = ""
    for i, ((bx, by), ln, h) in enumerate(TOES):
        toe = [(bx, by + h), (bx + ln * 0.7, by + h * 0.9), (bx + ln * 0.92, by + h * 0.5), (bx + ln * 0.9, by), (bx, by)]
        tip = (bx + ln * 0.88, by + h * 0.42)
        nail = shift(K.claw((0, 0), 0.05, h * 0.75), tip)                 # short blunt ungual, not a hooked claw
        out += piv(f"toe-{side}-{len(TOES) - i}", f"{C}-toe", *F(bx + o[0], by + o[1]),
                   part(m(toe, o), skip=(4,), far=far, tex=False) + path(K.smooth(m(rot_about(nail, tip, -10), o))[0], CLAW, 0.85 if far else None))
    return out

def hind_leg(side):
    far = side == "far"; o = FAR_LEG if far else (0, 0)
    nail = rot_about(K.claw((-0.18, 0.2), 0.05, 0.035), (-0.18, 0.2), 200)
    hallux = piv(f"toe-{side}-0", f"{C}-toe", *F(-0.05 + o[0], 0.25 + o[1]),
                 path(K.smooth(m(nail, o))[0], CLAW, 0.85 if far else None) + part(m(HALLUX, o), skip=(4,), far=far, tex=False))
    foot = piv(f"foot-{side}", f"{C}-foot", *F(ANKLE[0] + o[0], ANKLE[1] + o[1]), hallux + part(m(FOOT, o), far=far, tex=False) + toes(side, far, o))
    shin = piv(f"shin-{side}", f"{C}-shin", *F(KNEE[0] + o[0], KNEE[1] + o[1]), foot + part(m(SHIN, o), far=far))
    thigh = f'<g id="thigh-{side}" class="{C}-thigh">' + part(m(THIGH, o), skip=(0, 1, 2, 5, 6, 7, 8, 9), far=far) + "</g>"   # ink only the knee
    return piv(f"leg-{side}", f"{C}-leg{'' if not far else '-far'}", *F(HIP[0] + o[0], HIP[1] + o[1]), shin + thigh)

# ------------------------------------------------------------------ arms: upper arm > forearm > small three-fingered hand
UPPER_ARM = [(0.91, 1.4), (1.06, 1.39), (1.09, 1.22), (1.07, 1.09), (0.99, 1.04), (0.93, 1.12)]
FOREARM = [(0.98, 1.14), (1.1, 1.15), (1.21, 1.03), (1.18, 0.94), (1.1, 0.94), (0.98, 1.03)]
PALM = [(1.13, 1.0), (1.22, 1.0), (1.24, 0.93), (1.17, 0.9), (1.12, 0.94)]
FINGERS = [((1.22, 0.97), -30, 0.06, 0.04, 0.025), ((1.21, 0.94), -50, 0.07, 0.04, 0.025), ((1.18, 0.91), -70, 0.06, 0.035, 0.022)]

def finger(base, ang, flen, clen, ch):
    body = rot([(0, 0.016), (flen, 0.013), (flen + 0.01, 0), (flen, -0.013), (0, -0.016), (-0.01, 0)], ang)
    tip = rot([(flen, 0)], ang)[0]
    return shift(body, base), shift(rot(K.claw((0, 0), clen, ch), ang - 10), (base[0] + tip[0], base[1] + tip[1]))

def arm(side):
    far = side == "far"; o = FAR_ARM if far else (0, 0)
    fingers = ""
    for i, spec in enumerate(FINGERS):
        fb, cl = finger(*spec)
        fingers += piv(f"finger-{side}-{i + 1}", f"{C}-finger", *F(spec[0][0] + o[0], spec[0][1] + o[1]),
                       part(m(fb, o), far=far, tex=False) + path(K.smooth(m(cl, o))[0], CLAW, 0.85 if far else None))
    hand = piv(f"hand-{side}", f"{C}-hand", *F(WRIST[0] + o[0], WRIST[1] + o[1]), fingers + part(m(PALM, o), far=far, tex=False))
    forearm = piv(f"forearm-{side}", f"{C}-forearm", *F(ELBOW[0] + o[0], ELBOW[1] + o[1]), part(m(FOREARM, o), far=far) + hand)
    upper = f'<g id="upper-arm-{side}" class="{C}-upper-arm">' + part(m(UPPER_ARM, o), skip=(0, 1, 4, 5), far=far) + "</g>"   # ink only the elbow
    return piv(f"arm-{side}", f"{C}-arm{'' if not far else '-far'}", *F(SHOULDER[0] + o[0], SHOULDER[1] + o[1]), forearm + upper)

# ------------------------------------------------------------------ tail: base, middle, tip (stiffened by ossified tendons, never whip-like)
TAIL_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in
                      [(0.0, 1.42, 0.5), (-0.7, 1.4, 0.42), (-1.3, 1.34, 0.3), (-1.85, 1.29, 0.17), (-2.25, 1.26, 0.03)]])
def tendons(k, s0, s1):
    """faint trellis of ossified tendons along the tail (the caudal basket), riding on each segment"""
    out = ""
    for q in range(4):
        x, y, tx, ty, d = TAIL_SPINE.at(s0 + (s1 - s0) * (q + 0.5) / 4); nx, ny = -ty, tx
        a = (x + nx * d * 0.12 - tx * d * 0.2, y + ny * d * 0.12 - ty * d * 0.2); b = (x - nx * d * 0.12 + tx * d * 0.2, y - ny * d * 0.12 + ty * d * 0.2)
        out += f"M{K._f(a)} L{K._f(b)} "
    return line(out, 0.14, 1.6)
TAIL = K.segmented(LOOK, TAIL_SPINE, [0, 0.33, 0.66, 1.0], ["tail", "tail-2", "tail-3"], 0.3 * S, [3, 3, 2],
                   tip_cap=0.4, joint_cap=0.5, tight_joints=True, tuck_overlap=True, joint_line=0, layers=tendons)

# ------------------------------------------------------------------ head: cranium with the bony dome, snout, beak, lower jaw
HF = K.Frame(0, 0, S)
SKULL = [(-0.06, 0.02), (-0.12, 0.14), (-0.12, 0.24), (-0.02, 0.3), (0.3, 0.32), (0.42, 0.26), (0.52, 0.18), (0.58, 0.1),
         (0.6, 0.04), (0.5, 0.0), (0.25, -0.01), (0.05, -0.01)]
DOME = [(-0.05, 0.27), (-0.08, 0.36), (0.0, 0.46), (0.12, 0.52), (0.24, 0.5), (0.33, 0.42), (0.37, 0.31), (0.2, 0.28)]
BEAK_UP = [(0.55, 0.08), (0.62, 0.055), (0.645, -0.01), (0.6, -0.03), (0.53, -0.005)]
MANDIBLE = [(-0.07, 0.04), (0.2, 0.005), (0.45, 0.005), (0.56, -0.01), (0.6, -0.05), (0.52, -0.09), (0.3, -0.11), (0.08, -0.105), (-0.08, -0.05)]
BEAK_LO = [(0.55, -0.01), (0.615, -0.035), (0.59, -0.08), (0.53, -0.07)]
JAW_HINGE, HEAD_JOINT = (0.0, 0.0), (-0.06, 0.16)    # jaw opens at its rear hinge; the head pitches at the back of the cranium
EYE_NEAR, EYE_FAR = (0.22, 0.19), (0.26, 0.14)
REAR_NODES = [(-0.115, 0.27, 0.026), (-0.135, 0.2, 0.027), (-0.125, 0.13, 0.025), (-0.08, 0.07, 0.022), (-0.06, 0.33, 0.022)]
SNOUT_NODES = [(0.4, 0.285, 0.018), (0.46, 0.245, 0.02), (0.515, 0.2, 0.017)]
UPPER_TEETH = [(x, 0.022) for x in (0.24, 0.3, 0.36, 0.42, 0.48)]
LOWER_TEETH = [(x, 0.02) for x in (0.27, 0.33, 0.39, 0.45)]

def leaf_row(gid, spec, y0, down):
    """small leaf-shaped cheek teeth, hidden by the cheeks when the mouth is closed"""
    out = ""
    for x, ln in spec:
        w = ln * 0.55; tip = (x, y0 - ln if down else y0 + ln)
        pts = [(x - w, y0), (x - w * 0.8, y0 + (-ln * 0.6 if down else ln * 0.6)), tip, (x + w * 0.8, y0 + (-ln * 0.6 if down else ln * 0.6)), (x + w, y0)]
        fill, out_d = K.smooth(HF.pts(pts), skip=(4,))
        out += path(fill, IVORY) + stroke(out_d, 1.1)
    return f'<g id="{gid}" class="{C}-teeth">{out}</g>'

def node(x, y, r):
    cx, cy = HF(x, y); rr = r * S
    return (f'<circle cx="{cx}" cy="{cy}" r="{rr:.1f}" fill="{BONE}"></circle><circle cx="{cx}" cy="{cy}" r="{rr:.1f}" fill="{LOOK.url("shade")}"></circle>'
            f'<circle cx="{cx}" cy="{cy}" r="{rr:.1f}" fill="none" stroke="{OL}" stroke-width="2"></circle>')

dome_d = K.smooth(HF.pts(DOME))[0]
DOME_G = (f'<g id="dome" class="{C}-dome">'
          + path(dome_d, BONE) + path(dome_d, LOOK.url("shade")) + path(dome_d, LOOK.url("light"))
          + "".join(stroke(f"M{K._f(HF(x0, y0))} Q{K._f(HF(x0 + 0.1, y0 + 0.06))} {K._f(HF(x0 + 0.22, y0))}", 1.3, OL, 0.22)
                    for x0, y0 in [(0.02, 0.38), (0.06, 0.44)])                       # growth texture on the bone
          + stroke(K.smooth(HF.pts(DOME), skip=(7,))[1], 3) + "</g>")
NODES_G = f'<g id="nodes" class="{C}-nodes">' + "".join(node(*n) for n in REAR_NODES + SNOUT_NODES) + "</g>"
ex, ey = HF(*EYE_NEAR)
SKULL_G = (f'<g id="skull" class="{C}-skull">'
           + f'<g id="eye-far" class="{C}-eye-far">{K.eye(*HF(*EYE_FAR), f"{C}-eyelid", r=4.6)}</g>'
           + part(HF.pts(SKULL), light=True, skip=(3, 11))
           + f'<g id="upper-jaw" class="{C}-upper-jaw">'
           + line(f"M{K._f(HF(0.04, 0.1))} Q{K._f(HF(0.12, 0.05))} {K._f(HF(0.1, 0.0))}", 0.16, 1.8)   # crease over the jaw muscles
           + f'<ellipse cx="{HF(0.555, 0.11)[0]}" cy="{HF(0.555, 0.11)[1]}" rx="3.4" ry="2.4" fill="{OL}" opacity="0.6"></ellipse>'   # nostril
           + f'<g id="beak-upper" class="{C}-beak">' + part(HF.pts(BEAK_UP), skip=(4,), tex=False).replace(SKIN, "#4A3A30", 1) + "</g>"
           + "</g>"
           + DOME_G + NODES_G
           + f'<g id="eye-near" class="{C}-eye">{K.eye(ex, ey, f"{C}-eyelid", r=6.4)}'
           + stroke(f"M{K._f(HF(0.16, 0.235))} Q{K._f(HF(0.22, 0.255))} {K._f(HF(0.29, 0.225))}", 2.4) + "</g>"   # brow under the dome rim
           + "</g>")
JAW = piv("jaw", f"{C}-jaw", *HF(*JAW_HINGE),
          path(K.smooth(HF.pts([(-0.04, 0.01), (0.1, 0.05), (0.3, 0.045), (0.5, 0.03), (0.55, 0.0), (0.1, -0.02)]))[0], "#4A2226")   # mouth lining
          + leaf_row("teeth-lower", [(x, 0.03) for x, _ in LOWER_TEETH], 0.012, down=False)
          + part(HF.pts(MANDIBLE), skip=(0, 1), belly=K.smooth(HF.pts([(0.05, -0.095), (0.3, -0.1), (0.5, -0.075), (0.3, -0.08), (0.08, -0.08)]))[0])
          + f'<g id="beak-lower" class="{C}-beak">' + part(HF.pts(BEAK_LO), skip=(3,), tex=False).replace(SKIN, "#4A3A30", 1) + "</g>")
MOUTH = path(K.smooth(HF.pts([(0.0, 0.02), (0.5, 0.02), (0.52, -0.03), (0.05, -0.04)]))[0], "#4A2226")
HEAD_ANGLE = 6
HEAD_AT = F(1.5, 1.56)
HEAD = (f'<g transform="translate({HEAD_AT[0]:.1f} {HEAD_AT[1]:.1f}) rotate({HEAD_ANGLE})">'
        + piv("head", f"{C}-head", *HF(*HEAD_JOINT), MOUTH + leaf_row("teeth-upper", [(x, 0.03) for x, _ in UPPER_TEETH], 0.012, down=True) + JAW + SKULL_G) + "</g>")

# ------------------------------------------------------------------ neck: short, strong, gentle S (never swan-like)
NECK_SPINE = K.Spine([(*F(x, y), d * S) for x, y, d in [(0.75, 1.4, 0.54), (1.15, 1.5, 0.44), (1.42, 1.66, 0.38), (1.58, 1.74, 0.34)]])
NECK = K.segmented(LOOK, NECK_SPINE, [0, 1.0], ["neck"], 0, [2], tip_cap=0.1, end=HEAD, joint_line=0)

# ------------------------------------------------------------------ torso: compact, broad pelvis, deep belly
BACK = [(-0.55, 1.5), (-0.4, 1.58), (-0.05, 1.66), (0.35, 1.68), (0.65, 1.67), (0.82, 1.66)]
def neck_top(xm):
    """point on the neck's top edge (metres) nearest to x = xm"""
    tops = []
    for q in range(0, int(NECK_SPINE.length), 2):
        x, y, tx, ty, d = NECK_SPINE.at(q); nx, ny = -ty, tx
        if ny > 0: nx, ny = -nx, -ny
        tops.append(((x + nx * d / 2 - F.x0) / S, (F.g - (y + ny * d / 2)) / S))
    return min(tops, key=lambda p: abs(p[0] - xm))
FRONT_TOP = [neck_top(x) for x in (0.95, 1.08)]
FRONT_CAP = [(1.2, 1.62)]
def inset(ps, c=(0.4, 1.2), d=0.012):
    """pull a piece a hair inside the body outline so it never pokes past it"""
    return [(x + (c[0] - x) * d / max(math.dist((x, y), c), 1e-6), y + (c[1] - y) * d / max(math.dist((x, y), c), 1e-6)) for x, y in ps]
BARREL = BACK[1:] + FRONT_TOP + FRONT_CAP + [(1.28, 1.3), (1.22, 1.06), (0.95, 0.88), (0.5, 0.8), (0.1, 0.86), (-0.2, 1.0), (-0.42, 1.18), (-0.58, 1.36)]
nb = len(BACK) - 1 + len(FRONT_TOP)
BELLY = [(1.22, 1.06), (0.95, 0.88), (0.5, 0.8), (0.1, 0.86), (0.12, 0.95), (0.5, 0.92), (0.95, 1.0), (1.2, 1.18)]
CHEST = [(0.6, 1.66), (0.82, 1.66)] + FRONT_TOP + FRONT_CAP + [(1.28, 1.3), (1.22, 1.06), (0.95, 0.88), (0.6, 0.82), (0.55, 1.2)]
PELVIS = [(-0.4, 1.58), (-0.05, 1.66), (0.35, 1.67), (0.5, 1.3), (0.4, 0.82), (0.1, 0.86), (-0.2, 1.0), (-0.42, 1.18), (-0.58, 1.36)]
BACK_SPINE = K.Spine([(*F(x, y - 0.2), 0.36 * S) for x, y in BACK[1:]])   # stripes start just under the back edge
body_poly = m([(-0.4, 1.5), (0.5, 1.55), (1.1, 1.4), (1.1, 1.0), (0.5, 0.9), (-0.2, 1.1)])
BODY = piv("body", f"{C}-body", *F(0.4, 0.9), (
    f'<g id="abdomen" class="{C}-abdomen">' + part(m(BARREL), skip=(0, nb - 1, nb, len(BARREL) - 1), belly=K.smooth(m(BELLY))[0],
                                                   layers=K.spine_stripes(BACK_SPINE, 0, BACK_SPINE.length, 5) + dots(body_poly, 70, 1.4, 2.6, 0.08, seed=23)) + "</g>"
    + f'<g id="pelvis" class="{C}-pelvis">' + part(m(inset(PELVIS)), skip=tuple(range(len(PELVIS)))) + "</g>"
    + f'<g id="chest" class="{C}-chest">' + part(m(inset(CHEST)), skip=tuple(range(len(CHEST))),
                                                  belly=K.smooth(m([(1.22, 1.06), (0.95, 0.88), (0.62, 0.84), (0.66, 0.92), (0.95, 1.0), (1.2, 1.18)]))[0]) + "</g>"))

# ------------------------------------------------------------------ hidden skeletal guide
def _guide():
    bones = f"M{K._f(F(*HIP))} L{K._f(F(*KNEE))} L{K._f(F(*ANKLE))} M{K._f(F(*SHOULDER))} L{K._f(F(*ELBOW))} L{K._f(F(*WRIST))}"
    spines = "".join('<path d="M' + " L".join(K._f(sp.at(sp.length * k / 20)[:2]) for k in range(21)) + '" fill="none" stroke="#3A7BD5" stroke-width="2"></path>'
                     for sp in (TAIL_SPINE, NECK_SPINE))
    joints = "".join(f'<circle cx="{F(*p)[0]}" cy="{F(*p)[1]}" r="4" fill="#E5484D"></circle>' for p in (HIP, KNEE, ANKLE, SHOULDER, ELBOW, WRIST))
    return (f'<g id="skeleton-guide" class="{C}-guide" display="none" pointer-events="none">'
            f'<path d="{bones}" fill="none" stroke="#3A7BD5" stroke-width="3"></path>{spines}{joints}</g>')

FRAG = piv("act", f"{C}-act", *F(*HIP), hind_leg("far") + arm("far") + TAIL + NECK + BODY + hind_leg("near") + arm("near") + _guide())

# ------------------------------------------------------------------ move: head-butt (one lunge; the behaviour is debated, see the guide)
ACTION = {
    "head": [(0, "rotate(0)"), (0.28, "rotate(-7deg)"), (0.42, "rotate(-7deg)"), (0.52, "rotate(15deg)"),
             (0.6, "rotate(13deg)"), (0.8, "rotate(4deg)"), (1, "rotate(0)")],
    "tail": [(0, "rotate(0)"), (0.28, "rotate(1deg)"), (0.52, "rotate(5deg)"), (0.7, "rotate(4deg)"), (1, "rotate(0)")],
    "act": [(0, "translateX(0)"), (0.28, "translateX(-14px)"), (0.42, "translateX(-14px)"), (0.52, "translateX(26px)"),
            (0.6, "translateX(20px)"), (0.82, "translateX(4px)"), (1, "translateX(0)")],
}
GSAP = """      .to(parts.act, { x: -14, duration: 0.45, ease: 'power2.out' }, 0)
      .to(parts.head, { rotation: -7, duration: 0.45, ease: 'power2.out' }, 0)
      .to(parts.act, { x: 26, duration: 0.16, ease: 'power3.in' }, 0.7)
      .to(parts.head, { rotation: 15, duration: 0.16, ease: 'power3.in' }, 0.7)
      .to(parts.tail, { rotation: 5, duration: 0.2, ease: 'power2.out' }, 0.7)
      .to(parts.act, { x: 0, duration: 0.8, ease: 'elastic.out(1, 0.55)' }, 0.95)
      .to(parts.head, { rotation: 0, duration: 0.7, ease: 'power2.inOut' }, 0.98)
      .to(parts.tail, { rotation: 0, duration: 0.7, ease: 'power2.inOut' }, 0.98)"""

IDS = ["act", "body", "chest", "abdomen", "pelvis", "tail", "tail-2", "tail-3", "neck", "head", "skull", "dome", "nodes",
       "upper-jaw", "jaw", "teeth-upper", "teeth-lower", "eye-near", "eye-far", "leg-near", "leg-far", "arm-near", "arm-far"]
_tip = (HEAD_AT[0] + math.cos(math.radians(HEAD_ANGLE)) * 0.62 * S, HEAD_AT[1] + math.sin(math.radians(HEAD_ANGLE)) * 0.62 * S)
MIDLINE = ([TAIL_SPINE.at(TAIL_SPINE.length * (1 - k / 10))[:2] for k in range(11)] + [F(0.4, 1.25)]
           + [NECK_SPINE.at(NECK_SPINE.length * k / 4)[:2] for k in range(5)] + [_tip])

SPEC = dict(
    code=C, slug="pachycephalosaurus", board="Pachycephalosaurus", name="Pachycephalosaurus", short="Pachycephalosaurus", look=LOOK,
    viewbox=(1000, 560), frag=FRAG, ids=IDS, action=ACTION, dur=1.6, gsap=GSAP,
    action_label="Make the Pachycephalosaurus head-butt", action_verb="head-butt", page_bg="#DCD3BF",
    title="Pachycephalosaurus", title_px=118, binomial="Pachycephalosaurus wyomingensis", subtitle="the thick-headed lizard",
    paragraph="A bipedal plant-and-more eater with a skull roof of solid bone, a crown of bony knobs and a long, level tail for balance.",
    facts=[("4.5 m", "snout to tail tip"), ("69–66", "million years ago"), ("25 cm", "dome thickness, up to")],
    footer="Known mostly from skulls, found in the Hell Creek Formation of Montana and South Dakota and the Lance Formation of Wyoming.",
    hint="Tap the Pachycephalosaurus to head-butt", skin_swatches=["#8A6A52", "#7A8450", "#6E7C8A", "#A06A5E"],
    dino_top=110, midline=MIDLINE, ground=F.g,
)

if __name__ == "__main__":
    K.write_all(SPEC)          # this rework round: svg/ and gsap/ only; poster and rig board follow later
    print("ok")
