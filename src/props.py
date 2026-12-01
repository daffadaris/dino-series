"""Fossil props for the episodes, in the big-head explainer look (flat fills, one shade gradient, charcoal outer lines).
Original drawings from general anatomy only. Each prop is its own SVG with a transparent background; running this
writes svg/props/<name>.svg and public/sprites/props/<name>.png at 2x.

- horn-healed: Triceratops brow-horn core with two T. rex tooth pits whose rims healed (Happ 2008).
- trike-skull: Triceratops skull, side view facing left: tooth scores on the frill and on the occipital condyle
  (Fowler et al. 2012). It sits on neck-bones and pops off in Ep01.
- neck-bones: a fused front neck block and four vertebrae; the block's socket takes the skull's condyle.
Run: python3 src/props.py"""
import pathlib
import random
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from dinokit import OL
from sprites import browser, shoot

ROOT = HERE.parent
FOSSIL, FOSSIL_DK, HEALED, PIT, FRILL = "#E2CFA6", "#B79A6E", "#F6EBD0", "#5B4434", "#E9D9B6"
OW = 5


def defs(*ids):
    """vertical shade gradient per fill: light on top, the fill's dark tone at the bottom"""
    return "<defs>" + "".join(
        f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="{FOSSIL_DK}" stop-opacity="0"/>'
        f'<stop offset="1" stop-color="{FOSSIL_DK}" stop-opacity="0.75"/></linearGradient>' for i in ids) + "</defs>"


def shape(d, fill, grad="shade", w=OW):
    return f'<path d="{d}" fill="{fill}"/><path d="{d}" fill="url(#{grad})"/><path d="{d}" fill="none" stroke="{OL}" stroke-width="{w}" stroke-linejoin="round"/>'


def line(d, color=FOSSIL_DK, w=3.2):
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>'


def pit(x, y, r, healed):
    """tooth puncture; a healed one has an uneven, raised rim of new bone (seeded, so rebuilds match)"""
    out = ""
    if healed:
        rnd = random.Random(f"pit-{x}-{y}")
        pts = [(x + c * r * (1.7 + rnd.uniform(-0.18, 0.18)), y + s_ * r * (1.45 + rnd.uniform(-0.18, 0.18))) for c, s_ in _ring(18)]
        out += f'<path d="{_smooth(pts)}" fill="{HEALED}" stroke="{FOSSIL_DK}" stroke-width="3" stroke-linejoin="round"/>'
    return out + f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * 0.8:.1f}" fill="{PIT}"/>'


def _smooth(pts):
    """closed curve through the midpoints, using each point as a quadratic control"""
    mids = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) for a, b in zip(pts, pts[1:] + pts[:1])]
    return f"M{mids[-1][0]:.1f} {mids[-1][1]:.1f} " + " ".join(f"Q{p[0]:.1f} {p[1]:.1f} {m[0]:.1f} {m[1]:.1f}" for p, m in zip(pts, mids)) + " Z"


def _ring(n):
    import math
    return [(math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)) for k in range(n)]


def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return tuple(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def svg(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{defs("shade")}{body}</svg>'


# ---------------------------------------------------------------- horn-healed (800 x 360; base left, tip right)
HORN_D = ("M122 172 C300 156 540 128 704 70 C600 140 380 250 142 306 "
          "L130 288 L112 266 L126 246 L108 220 L124 198 Z")
HORN = svg(800, 360,
           shape(HORN_D, FOSSIL)
           + line("M150 210 C320 185 500 145 650 104") + line("M160 250 C330 220 480 175 610 125")   # vascular grooves
           + line("M118 200 C120 230 124 260 132 290", OL, 3)                                         # broken base
           + pit(398, 180, 15, True) + pit(470, 160, 13, True)
           + line("M545 140 L565 128", PIT, 4) + line("M552 152 L574 139", PIT, 4))                   # small unhealed scrapes

# ---------------------------------------------------------------- trike-skull (1000 x 620; beak left, condyle at 626 420)
FRILL_EDGE = [((610, 52), (690, 22), (790, 40), (860, 100)), ((860, 100), (910, 145), (920, 220), (880, 280)),
              ((880, 280), (850, 320), (800, 335), (740, 340))]
SKULL_D = ("M78 392 C100 350 150 318 210 304 L250 296 C300 286 340 276 372 262 L430 236 C460 170 520 90 610 52 "
           + " ".join(f"C{b[0]} {b[1]} {c[0]} {c[1]} {d[0]} {d[1]}" for _, b, c, d in FRILL_EDGE)
           + " C690 345 650 360 630 392 L600 430 L572 470 C440 488 240 462 130 424 C100 414 84 404 78 392 Z")


def epoccipitals():
    out = ""
    for seg in FRILL_EDGE:
        for t in (0.15, 0.4, 0.65, 0.9):
            x, y = bez(*seg, t)
            x2, y2 = bez(*seg, min(1, t + 0.02))
            nx, ny = y2 - y, -(x2 - x)                       # outward normal (edge runs clockwise)
            n = (nx * nx + ny * ny) ** 0.5 or 1
            nx, ny = nx / n, ny / n
            tx, ty = -ny, nx
            out += (f'<path d="M{x - tx * 14:.1f} {y - ty * 14:.1f} L{x + nx * 20:.1f} {y + ny * 20:.1f} L{x + tx * 14:.1f} {y + ty * 14:.1f} Z" '
                    f'fill="{FRILL}" stroke="{OL}" stroke-width="4" stroke-linejoin="round"/>')
    return out


def brow_horn(dx, dy, fill):
    return shape(f"M{382 + dx} {262 + dy} C{340 + dx} {200 + dy} {285 + dx} {120 + dy} {228 + dx} {66 + dy} "
                 f"C{310 + dx} {104 + dy} {390 + dx} {170 + dy} {442 + dx} {234 + dy} Z", fill)


SKULL = svg(1000, 620,
            brow_horn(36, 8, FOSSIL_DK)                                    # far horn
            + epoccipitals()
            + shape("M606 418 C606 398 630 392 644 406 C658 420 650 446 626 448 C610 448 604 434 606 418 Z", HEALED)  # occipital condyle
            + line("M624 412 L638 438", PIT, 3.4) + line("M634 406 L648 428", PIT, 3.4)                              # tooth scores, condyle
            + shape(SKULL_D, FOSSIL)
            + "".join(line(f"M{x} {y} L{x + 34} {y + 30}", PIT, 4) for x, y in ((690, 190), (722, 182), (754, 176), (786, 172)))  # frill scores
            + shape("M226 300 C220 268 226 246 236 230 C250 252 262 272 270 292 Z", FOSSIL)                          # nasal horn
            + brow_horn(0, 0, FOSSIL)
            + f'<ellipse cx="410" cy="300" rx="27" ry="21" fill="{PIT}"/><ellipse cx="180" cy="342" rx="22" ry="14" fill="{PIT}"/>'
            + line("M108 404 C250 428 420 444 566 450", OL, 4)              # mouth line
            + line("M452 450 C462 416 492 402 516 410", FOSSIL_DK)          # coronoid process
            + line("M480 322 C540 312 600 322 640 352") + line("M720 290 C770 262 820 242 850 222"))  # cracks

# ---------------------------------------------------------------- neck-bones (760 x 300; socket at 64 205, ground 280)
def vertebra(x, w, h, spine):
    """spool-shaped centrum with a neural spine leaning back"""
    top, bot = 272 - h, 272
    body = (f"M{x} {top} C{x + w * 0.3} {top + 9} {x + w * 0.7} {top + 9} {x + w} {top} "
            f"C{x + w + 9} {top + h * 0.35} {x + w + 9} {bot - h * 0.35} {x + w} {bot} "
            f"C{x + w * 0.7} {bot - 9} {x + w * 0.3} {bot - 9} {x} {bot} C{x - 9} {bot - h * 0.35} {x - 9} {top + h * 0.35} {x} {top} Z")
    sp = (f"M{x + w * 0.22} {top + 8} C{x + w * 0.3} {top - spine * 0.5} {x + w * 0.5} {top - spine} {x + w * 0.78} {top - spine - 4} "
          f"C{x + w * 0.74} {top - spine * 0.5} {x + w * 0.7} {top - 4} {x + w * 0.72} {top + 8} Z")
    return shape(sp, FOSSIL) + shape(body, FOSSIL)


NECK = svg(760, 300,
           "".join(vertebra(x, 104, h, s) for x, h, s in ((604, 78, 80), (490, 84, 88), (376, 90, 96), (262, 96, 104)))
           + shape("M140 150 C150 104 182 72 226 62 C216 98 214 124 220 150 Z", FOSSIL)              # spine of the fused block
           + shape("M64 150 C110 140 200 138 254 146 C264 186 264 236 254 270 C200 280 110 278 64 262 "
                   "C84 236 90 220 90 206 C90 192 84 172 64 150 Z", FOSSIL)                         # fused front neck block
           + f'<path d="M64 156 C46 176 44 236 64 256 C80 236 84 176 64 156 Z" fill="{PIT}"/>')   # socket for the condyle

# ---------------------------------------------------------------- spino-holotype-skeleton (920 x 460; Stromer 1915 lost holotype fossils)
def _spino_dorsal(x, w, h, spine_h, tilt=0):
    """dorsal vertebra centrum + tall narrow neural spine (up to 1.65 m+ in Spinosaurus)"""
    top, bot = 376 - h, 376
    body = (f"M{x} {top} C{x + w * 0.3} {top + 7} {x + w * 0.7} {top + 7} {x + w} {top} "
            f"C{x + w + 6} {top + h * 0.35} {x + w + 6} {bot - h * 0.35} {x + w} {bot} "
            f"C{x + w * 0.7} {bot - 7} {x + w * 0.3} {bot - 7} {x} {bot} C{x - 6} {bot - h * 0.35} {x - 6} {top + h * 0.35} {x} {top} Z")
    sx0, sx1 = x + w * 0.24, x + w * 0.76
    tx = (sx0 + sx1) / 2 + tilt
    sp = (f"M{sx0:.1f} {top + 4} L{tx - 9:.1f} {top - spine_h + 14:.1f} "
          f"Q{tx:.1f} {top - spine_h:.1f} {tx + 10:.1f} {top - spine_h + 14:.1f} "
          f"L{sx1:.1f} {top + 4} Z")
    return shape(sp, FOSSIL, w=4) + line(f"M{tx:.1f} {top - spine_h + 24:.1f} L{tx - tilt * 0.3:.1f} {top - 6:.1f}", FOSSIL_DK, 2.2) + shape(body, FOSSIL, w=4)


def _holotype_jaw():
    """preserved partial dentary with straight conical teeth (original drawing from general anatomy)"""
    jaw = "M624 314 C695 316 785 312 856 302 C874 306 878 326 864 342 C795 358 700 370 618 368 L610 344 Z"
    teeth = "".join(
        f'<path d="M{x} {y} L{x + 6} {y - th} L{x + 12} {y} Z" fill="{HEALED}" stroke="{OL}" stroke-width="3" stroke-linejoin="round"/>'
        for x, y, th in ((648, 315, 22), (674, 315, 26), (702, 314, 24), (732, 313, 28), (762, 311, 25), (792, 309, 30), (824, 306, 34), (846, 304, 26))
    )
    return teeth + shape(jaw, FOSSIL, w=4.5) + line("M638 344 C710 346 785 340 848 328", FOSSIL_DK, 2.8)


SPINO_HOLOTYPE = svg(
    920, 460,
    # stone slab base holding the holotype bones (broken cleanly on the left/right edges)
    shape("M44 378 C180 364 740 362 886 382 L872 426 C680 436 220 434 58 424 Z", "#C4B496", w=4.5)
    + line("M240 388 L266 420 M568 380 L590 426", PIT, 3.2)  # fracture cracks across the matrix slab
    # rib arches behind the dorsal vertebrae
    + "".join(shape(f"M{x} 352 C{x - 16} 392 {x - 10} 406 {x + 8} 410 C{x + 12} 396 {x + 16} 374 {x + 20} 352 Z", FOSSIL_DK, w=3.2)
              for x in (176, 244, 312, 380, 448))
    # seven tall dorsal vertebrae (the famous sail spines of Stromer's holotype)
    + "".join(_spino_dorsal(x, 48, 52, sh, tilt) for x, sh, tilt in (
        (114, 152, -8), (176, 214, -6), (238, 256, -3), (300, 276, 0),
        (362, 268, 3), (424, 232, 6), (486, 174, 8),
    ))
    + _holotype_jaw()
)

# ---------------------------------------------------------------- spino-tail-skeleton (960 x 360; 2020 paddle tail, Ibrahim et al. 2020)
def _caudal(x, w, h, top_h, bot_h):
    """caudal vertebra with tall neural spine on top AND long haemal chevron below (paddle tail)"""
    cy = 186
    top, bot = cy - h / 2, cy + h / 2
    body = (f"M{x} {top:.1f} C{x + w * 0.3} {top + 5:.1f} {x + w * 0.7} {top + 5:.1f} {x + w} {top:.1f} "
            f"C{x + w + 4} {cy - h * 0.15:.1f} {x + w + 4} {cy + h * 0.15:.1f} {x + w} {bot:.1f} "
            f"C{x + w * 0.7} {bot - 5:.1f} {x + w * 0.3} {bot - 5:.1f} {x} {bot:.1f} "
            f"C{x - 4} {cy + h * 0.15:.1f} {x - 4} {cy - h * 0.15:.1f} {x} {top:.1f} Z")
    cx = x + w * 0.5
    ns = (f"M{cx - w * 0.24:.1f} {top + 2:.1f} L{cx - 10 - w * 0.16:.1f} {top - top_h + 10:.1f} "
          f"Q{cx - 10:.1f} {top - top_h:.1f} {cx - 10 + w * 0.18:.1f} {top - top_h + 10:.1f} "
          f"L{cx + w * 0.22:.1f} {top + 2:.1f} Z")
    ch = (f"M{cx - w * 0.18:.1f} {bot - 2:.1f} L{cx - 12 - w * 0.12:.1f} {bot + bot_h - 8:.1f} "
          f"Q{cx - 12:.1f} {bot + bot_h:.1f} {cx - 12 + w * 0.14:.1f} {bot + bot_h - 8:.1f} "
          f"L{cx + w * 0.16:.1f} {bot - 2:.1f} Z")
    return shape(ns, FOSSIL, w=3.4) + shape(ch, FOSSIL, w=3.4) + shape(body, HEALED, w=3.6)


SPINO_TAIL = svg(
    960, 360,
    # reconstructed paddle-tail silhouette behind the bones (opaque pale tint so alphaTest: 0.5 keeps it crisp)
    f'<path d="M904 128 C740 42 480 28 240 64 C135 84 68 126 42 186 C72 246 145 286 260 302 C500 326 740 304 904 236 Z" '
    f'fill="#C7D5D4" stroke="#4F6E70" stroke-width="4" stroke-dasharray="12 8"/>'
    # 13 articulated caudal vertebrae tapering toward the left tip, deepest paddle through the middle
    + "".join(_caudal(x, w, h, th, bh) for x, w, h, th, bh in (
        (850, 52, 46, 72, 54), (792, 50, 44, 96, 72), (736, 48, 42, 118, 86),
        (680, 46, 40, 134, 96), (626, 45, 38, 142, 102), (572, 44, 36, 146, 106),
        (518, 43, 35, 144, 104), (465, 42, 33, 136, 98), (414, 41, 32, 124, 90),
        (364, 40, 30, 110, 80), (316, 38, 28, 92, 68), (270, 36, 26, 74, 54),
        (226, 34, 24, 54, 40), (184, 32, 22, 36, 28), (146, 28, 18, 22, 16),
    ))
)

# ---------------------------------------------------------------- bahariya-fish (560 x 280; Cretaceous river fish facing left)
FISH_DEFS = (
    '<defs>'
    '<linearGradient id="fish-shade" x1="0" y1="0" x2="0" y2="1">'
    '<stop offset="0" stop-color="#FFF0D8" stop-opacity="0.34"/>'
    '<stop offset="0.35" stop-color="#FFF0D8" stop-opacity="0"/>'
    '<stop offset="0.7" stop-color="#1D1E30" stop-opacity="0"/>'
    '<stop offset="1" stop-color="#1D1E30" stop-opacity="0.34"/>'
    '</linearGradient></defs>'
)
BAHARIYA_FISH = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="280" viewBox="0 0 560 280">'
    + FISH_DEFS
    # dorsal & pelvic prehistoric lobed fins + broad paddle tail
    + shape("M258 84 C282 32 332 24 358 58 C342 78 318 88 292 92 Z", "#558292", "fish-shade", w=4.5)
    + shape("M362 104 C384 68 416 64 432 94 C414 106 392 112 374 114 Z", "#558292", "fish-shade", w=4.5)
    + shape("M330 198 C356 238 394 242 414 214 C394 202 370 194 344 192 Z", "#558292", "fish-shade", w=4.5)
    + shape("M426 144 C462 110 506 72 536 66 C524 116 520 144 536 218 C504 208 462 178 426 156 Z", "#558292", "fish-shade", w=4.5)
    # main fish body (facing left toward Spinosaurus or leaping into jaws)
    + shape("M46 146 C72 98 158 68 266 76 C352 82 412 110 448 144 C412 184 348 214 260 216 C158 218 76 192 46 146 Z",
            "#78A9B8", "fish-shade", w=5)
    # pale belly band
    + '<path d="M68 164 C132 194 240 206 346 194 C386 188 418 172 436 154 C392 170 330 180 250 180 C168 180 104 172 68 164 Z" fill="#EFE6D0" opacity="0.88"/>'
    # subtle dorsal stripes + gill cover + pectoral fin
    + "".join(f'<path d="M{x} {y} C{x - 8} {y + 26} {x - 4} {y + 44} {x + 4} {y + 52}" fill="none" stroke="#365763" stroke-width="6" stroke-linecap="round" opacity="0.45"/>'
              for x, y in ((210, 82), (254, 80), (298, 84), (342, 92)))
    + line("M162 104 C178 134 176 164 156 188", OL, 4.2)
    + shape("M178 166 C206 178 232 204 226 232 C196 226 172 206 164 180 Z", "#558292", "fish-shade", w=4)
    # startled open mouth + big panicked explainer eye
    + f'<path d="M52 152 Q84 160 106 148" fill="none" stroke="{OL}" stroke-width="4.5" stroke-linecap="round"/>'
    + f'<circle cx="118" cy="126" r="18" fill="#FFFDF7" stroke="{OL}" stroke-width="4.5"/>'
    + f'<circle cx="113" cy="126" r="9.5" fill="{OL}"/><circle cx="116" cy="122" r="3.4" fill="#FFFFFF"/>'
    + '</svg>'
)

# ---------------------------------------------------------------- heron (480 x 620; explainer-style wading heron facing right)
HERON_DEFS = (
    '<defs>'
    '<linearGradient id="heron-shade" x1="0" y1="0" x2="0" y2="1">'
    '<stop offset="0" stop-color="#FFF0D8" stop-opacity="0.28"/>'
    '<stop offset="0.4" stop-color="#FFF0D8" stop-opacity="0"/>'
    '<stop offset="0.72" stop-color="#1D1E30" stop-opacity="0"/>'
    '<stop offset="1" stop-color="#1D1E30" stop-opacity="0.32"/>'
    '</linearGradient></defs>'
)
HERON = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="620" viewBox="0 0 480 620">'
    + HERON_DEFS
    # long stilt-like wading legs (far leg then near leg)
    + line("M226 392 L242 486 L236 588 M236 588 L266 594 M236 588 L216 594", OL, 10)
    + line("M226 392 L242 486 L236 588", "#9D8B68", 5)
    + line("M196 394 L188 492 L202 590 M202 590 L234 596 M202 590 L180 596", OL, 11)
    + line("M196 394 L188 492 L202 590", "#C5B084", 5.5)
    # feathered body + folded wing
    + shape("M72 342 C108 286 196 266 266 286 C298 296 306 346 276 382 C234 414 144 412 88 378 C70 368 62 356 72 342 Z",
            "#7D90A3", "heron-shade", w=5)
    + shape("M104 334 C148 298 216 292 262 316 C244 352 178 372 114 358 Z", "#5E7185", "heron-shade", w=4.2)
    # graceful S-curved neck + crest plume + sharp yellow fishing beak
    + shape("M252 296 C276 254 274 206 254 166 C244 142 252 106 284 96 C308 88 334 102 332 126 "
            "C330 144 306 146 296 164 C284 186 306 238 294 294 C288 320 264 328 252 296 Z",
            "#EAE5D9", "heron-shade", w=5)
    + shape("M272 106 C236 96 204 96 178 110 C206 114 236 120 268 124 Z", "#374454", "heron-shade", w=3.8)  # head plume
    + shape("M324 106 L446 122 L324 134 Z", "#E8B44C", "heron-shade", w=4.5)                                   # spear beak
    + line("M326 120 L432 122", OL, 3.2)
    # expressive explainer dot-eye + subtle blush
    + f'<ellipse cx="308" cy="126" rx="8" ry="5" fill="#E88A7A" opacity="0.5"/>'
    + f'<ellipse cx="306" cy="113" rx="6.5" ry="7.8" fill="{OL}"/><circle cx="308.5" cy="110" r="2.4" fill="#FFFFFF"/>'
    + '</svg>'
)

PROPS = {
    "horn-healed": (HORN, 800, 360),
    "trike-skull": (SKULL, 1000, 620),
    "neck-bones": (NECK, 760, 300),
    "spino-holotype-skeleton": (SPINO_HOLOTYPE, 920, 460),
    "spino-tail-skeleton": (SPINO_TAIL, 960, 360),
    "bahariya-fish": (BAHARIYA_FISH, 560, 280),
    "heron": (HERON, 480, 620),
}


def main(names=None):
    exe = browser()
    (ROOT / "svg" / "props").mkdir(parents=True, exist_ok=True)
    selected = names or list(PROPS)
    with tempfile.TemporaryDirectory() as t:
        for name in selected:
            src, w, h = PROPS[name]
            (ROOT / "svg" / "props" / f"{name}.svg").write_text(src, encoding="utf-8")
            big = src.replace(f'width="{w}" height="{h}"', f'width="{w * 2}" height="{h * 2}"', 1)
            shoot(exe, big, ROOT / "public" / "sprites" / "props" / f"{name}.png", w * 2, h * 2, pathlib.Path(t))


if __name__ == "__main__":
    main(sys.argv[1:])
