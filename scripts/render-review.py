"""Render a species' animated SVG in neutral and test poses onto one review board.

python -B scripts/render-review.py <slug> [<slug> ...]   ->  previews/<slug>-review.png
Poses use the series group ids (rotate in degrees, clockwise); ids a species lacks are skipped.
"""
import importlib.util
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("validator", ROOT / "scripts" / "validate-production-rig.py")
validator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(validator)

# shared test poses; each species overrides or extends below
STRIDE = {"leg-near": -16, "shin-near": 16, "foot-near": -8, "leg-far": 16, "shin-far": -8, "foot-far": 9,
          "foreleg-near": 12, "forearm-near": -8, "foreleg-far": -12, "forearm-far": 10}
POSES = {
    "titanosaur": {"Neck raised, jaw open": {"neck": -6, "neck-2": -5, "neck-3": -4, "head": -8, "jaw": 20},
                   "Stride, tail swing": {**STRIDE, "tail": -5, "tail-2": 6, "tail-3": 7, "tail-4": 8}},
    "spinosaurus": {"Head up, jaw open": {"neck": -6, "head": -8, "jaw": 24},
                    "Stride, tail swing": {**STRIDE, "arm-near": 15, "arm-far": -10, "tail": -7, "tail-2": 9, "tail-3": 10}},
    "stegosaurus": {"Head down, tail swing": {"neck": 8, "head": 8, "jaw": 15, "tail": -8, "tail-2": 10, "tail-3": 12},
                    "Stride": STRIDE},
    "pachycephalosaurus": {"Head down (butt)": {"head": 14, "neck": 8, "jaw": 15, "tail": -6, "tail-2": 6},
                           "Stride": {**STRIDE, "arm-near": 12, "arm-far": -10}},
    "ankylosaurus": {"Club swing": {"tail": -10, "tail-2": -8, "club": -6, "head": 6, "jaw": 15},
                     "Stride": STRIDE},
    "triceratops": {"Head down, jaw open": {"head": 12, "neck": 6, "jaw": 18},
                    "Stride, tail swing": {**STRIDE, "tail": -8, "tail-2": 8}},
}


def posed(markup, rotations):
    """set rotate() on the moving groups; the group itself has no transform in the series SVGs"""
    def one(match):
        gid = match.group(1)
        return match.group(0) + (f' transform="rotate({rotations[gid]})"' if gid in rotations else "")
    markup = re.sub(r'<g id="([^"]+)"', one, markup)
    return re.sub(r'class="([a-z]+)(anim|loop)( [^"]*)?"', 'class=""', markup, count=1)   # stop the idle animation


def board(slug):
    svg = (ROOT / "svg" / f"{slug}-animated.svg").read_text(encoding="utf-8")
    svg = svg[svg.index("<svg"):]
    poses = {"Neutral": {}, **POSES.get(slug, {})}
    panels = "".join(f'<section><h2>{name}</h2>{posed(svg, rot)}</section>' for name, rot in poses.items())
    page = ('<meta charset="utf-8"><style>body{margin:16px;background:#e9e5db;font:16px system-ui;color:#2a1c22}'
            'h1{margin:0 0 10px;font-size:22px}main{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}'
            'section{background:#f9f6ef;border:1px solid #c4bfb4;border-radius:8px;padding:8px}'
            'h2{font-size:15px;margin:0}svg{display:block;width:100%;height:auto}</style>'
            f'<h1>{slug} · review</h1><main>{panels}</main>')
    with tempfile.TemporaryDirectory(prefix="review-") as temp:
        html = Path(temp) / "board.html"
        html.write_text(page, encoding="utf-8")
        out = ROOT / "previews" / f"{slug}-review.png"
        validator.browser_run(validator.browser_path(), Path(temp) / "profile",
                              "--window-size=1440,400", f"--screenshot={out}", html.as_uri())
    return out


if __name__ == "__main__":
    for slug in sys.argv[1:]:
        print(board(slug))
