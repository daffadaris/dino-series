"""Validate and render the T. rex production rig with a Chromium browser."""
import argparse
from collections import Counter
import html
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CHARACTER = "tyrannosaurus-rex"
SVG_NS = "{http://www.w3.org/2000/svg}"
REQUIRED = {
    "torso", "trunk", "chest", "abdomen", "pelvis", "tail-base", "tail-middle", "tail-tip",
    "neck", "head", "skull", "upper-jaw", "lower-jaw", "teeth-upper", "teeth-lower",
    "eye-left", "eye-right", "skeleton-guide",
}
for side in ("left", "right"):
    REQUIRED.update(f"{side}-{part}" for part in (
        "upper-arm", "forearm", "hand", "finger-1", "finger-2",
        "thigh", "lower-leg", "foot", "toe-1", "toe-2", "toe-3", "hallux",
    ))

POSES = {
    "Neutral": {},
    "Open jaw and raised head": {"neck": -7, "head": -9, "lower-jaw": 32},
    "Stride and tail counter-swing": {
        "left-thigh": -18, "left-lower-leg": 18, "left-foot": -10,
        "right-thigh": 18, "right-lower-leg": -10, "right-foot": 11,
        "tail-base": -9, "tail-middle": 11, "tail-tip": 13,
    },
    "Braced stance": {
        "torso": -6, "neck": 8, "head": 10, "lower-jaw": 22,
        "left-upper-arm": 22, "left-forearm": -18, "left-hand": 12,
        "right-upper-arm": -16, "right-forearm": 20, "right-hand": -10,
        "tail-base": 9, "tail-middle": -11, "tail-tip": -13,
    },
}


def check_svg(path, rig):
    root = ET.parse(path).getroot()
    nodes = {node.get("id"): node for node in root.iter() if node.get("id")}
    ids = [node.get("id") for node in root.iter() if node.get("id")]
    assert len(ids) == len(nodes), f"Duplicate IDs: {Counter(ids)}"
    assert all(re.fullmatch(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*", name) for name in ids)
    assert REQUIRED <= {name for name, node in nodes.items() if node.tag == SVG_NS + "g"}, REQUIRED - nodes.keys()
    assert root.tag == SVG_NS + "svg"
    assert list(map(int, root.get("viewBox").split())) == rig["viewBox"]
    assert len(rig["viewBox"]) == 4 and min(rig["viewBox"][2:]) > 0
    for node in root.iter():
        assert node.tag.removeprefix(SVG_NS) in {
            "svg", "title", "g", "defs", "linearGradient", "radialGradient", "pattern",
            "stop", "path", "ellipse", "circle", "clipPath",
        }, node.tag
        for attr, value in node.attrib.items():
            if attr.endswith("href"):
                assert value.startswith("#") and value[1:] in nodes, value
            for ref in re.findall(r"url\(([^)]+)\)", value):
                assert ref.startswith("#") and ref[1:] in nodes, ref

    parents = {child: node for node in root.iter() for child in node}
    bone_ids = {bone["svgGroup"] for bone in rig["bones"]}
    assert len(bone_ids) == len(rig["bones"])
    assert sum(bone["parent"] is None for bone in rig["bones"]) == 1
    for bone in rig["bones"]:
        target = nodes[bone["svgGroup"]]
        assert target.tag == SVG_NS + "g" and target.get("transform") == "rotate(0)"
        assert all(float(target.attrib[f"data-rest-{axis}"]) == bone["pivot"][axis] for axis in "xy")
        assert all(float(target.attrib[f"data-pivot-{axis}"]) == bone["localPivot"][axis] for axis in "xy")
        ancestor = parents.get(target)
        while ancestor is not None and ancestor.get("id") not in bone_ids:
            ancestor = parents.get(ancestor)
        assert bone["parent"] == (ancestor.get("id") if ancestor is not None else None), bone["name"]
        lo, hi = bone["rotationLimits"]
        assert bone["axis"] == "z" and lo <= 0 <= hi
    for side in ("left", "right"):
        assert sum(name.startswith(f"{side}-finger-") for name in ids) == 2
        assert sum(name.startswith(f"{side}-toe-") for name in ids) == 3
    return len(ids)


def browser_path():
    cache = Path(os.environ.get("LOCALAPPDATA", "")) / "ms-playwright"
    chromium = sorted(cache.glob("chromium-*/chrome-win64/chrome.exe"), reverse=True)
    if chromium:
        return chromium[0]
    default = Path(os.environ.get("ProgramFiles(x86)", "C:/Program Files (x86)"))
    return default / "Microsoft/Edge/Application/msedge.exe"


def browser_run(browser, profile, *options):
    log = profile.parent / (profile.name + ".log")
    with log.open("wb") as stream:
        result = subprocess.run(
            [str(browser), "--headless", "--disable-gpu", "--disable-background-networking",
             "--no-first-run", f"--user-data-dir={profile}", *options],
            stdout=stream, stderr=subprocess.STDOUT, timeout=40,
        )
    output = log.read_text(encoding="utf-8", errors="replace")
    if result.returncode:
        raise RuntimeError(f"Browser exited with {result.returncode}: {output}")
    return output


def render_comparison(asset, browser, work, previews):
    legacy = ET.parse(ROOT / "svg" / "trex-animated.svg").getroot()
    legacy.attrib.pop("class", None)
    production = ET.parse(asset).getroot()
    ET.register_namespace("", SVG_NS[1:-1])
    panels = []
    for pose_name, rotations in (("Neutral", {}), ("Raised head and open jaw", POSES["Open jaw and raised head"])):
        for key, heading, root in (
            ("existing", "Series SVG (svg/trex-animated.svg)", legacy),
            ("prototype", "Production export (svg/tyrannosaurus-rex.svg)", production),
        ):
            drawing = ET.fromstring(ET.tostring(root))
            drawing.set("viewBox", "0 145 1000 400")
            drawing.set("width", "1000")
            drawing.set("height", "400")
            for node in drawing.iter():
                group = node.get("id")
                if key == "existing" and group == "jaw":
                    group = "lower-jaw"
                if group in rotations:
                    node.set("transform", f"rotate({rotations[group]})")
            picture = work / f"{key}-{len(panels)}.svg"
            ET.ElementTree(drawing).write(picture, encoding="utf-8")
            panels.append(f'<section><h2>{heading}</h2><p>{pose_name}</p>'
                          f'<img src="{picture.as_uri()}" alt="{heading}. {pose_name}"></section>')
    compare = work / "comparison.html"
    compare.write_text(
        '<meta charset="utf-8"><style>html{overflow:hidden}body{margin:24px;background:#e9e5db;color:#2a1c22;'
        'font:18px system-ui}h1{font-size:26px;margin:0 0 14px}main{display:grid;'
        'grid-template-columns:1fr 1fr;gap:16px}section{background:#f9f6ef;border:1px solid #c4bfb4;'
        'border-radius:10px;padding:12px}h2{font-size:19px;margin:0}p{font-size:14px;margin:4px 0}'
        'img{display:block;width:100%;height:auto}'
        '</style><h1>T. rex design comparison</h1><main>' + "".join(panels) + "</main>",
        encoding="utf-8",
    )
    png = previews / f"{CHARACTER}-comparison.png"
    browser_run(browser, work / "comparison-profile", "--window-size=1440,810", f"--screenshot={png}", compare.as_uri())
    if not png.is_file():
        raise RuntimeError(f"Browser did not write {png}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", type=Path, default=browser_path())
    parser.add_argument("--render", action="store_true", help="Write review images even if a check fails")
    args = parser.parse_args()
    asset = ROOT / "svg" / f"{CHARACTER}.svg"
    rig = json.loads((ROOT / "rigging" / f"{CHARACTER}-rig.json").read_text(encoding="utf-8"))
    count = check_svg(asset, rig)
    markup = asset.read_text(encoding="utf-8").split("?>", 1)[1]
    script = (Path(__file__).with_suffix(".js")).read_text(encoding="utf-8")
    with tempfile.TemporaryDirectory(prefix="relics-rig-", ignore_cleanup_errors=True) as temp:
        work = Path(temp)
        page = work / "validate.html"
        page.write_text(
            '<meta charset="utf-8"><style>body{margin:0}</style>' + markup + '<pre id="test-output"></pre>'
            + "<script>const rig=" + json.dumps(rig) + ";const poses=" + json.dumps(POSES)
            + ";" + script + "</script>", encoding="utf-8",
        )
        profile = work / "profile"
        dom = browser_run(args.browser, profile, "--dump-dom", page.as_uri())
        match = re.search(r'<pre id="test-output">(.+?)</pre>', dom)
        if not match:
            raise RuntimeError("Browser did not return validation results")
        result = json.loads(html.unescape(match[1]))
        result["svgIds"] = count
        print(json.dumps(result, indent=2))
        if args.render:
            previews = ROOT / "previews"
            previews.mkdir(exist_ok=True)
            width, height = rig["viewBox"][2:]
            for label, pose in POSES.items():
                # Browser-load the exact posed standalone SVG at 1:1 with alpha.
                drawing = ET.fromstring(markup)
                ET.register_namespace("", SVG_NS[1:-1])
                for node in drawing.iter():
                    name = node.get("id")
                    if name in pose:
                        node.set("transform", f"rotate({pose[name]})")
                page.write_text('<meta charset="utf-8"><style>body{margin:0}svg{display:block}</style>'
                                + ET.tostring(drawing, encoding="unicode"), encoding="utf-8")
                suffix = label.lower().replace(" ", "-")
                png = previews / f"{CHARACTER}-{suffix}.png"
                browser_run(args.browser, work / suffix, "--default-background-color=00000000",
                            f"--window-size={width},{height}", f"--screenshot={png}", page.as_uri())
                if not png.is_file():
                    raise RuntimeError(f"Browser did not write {png}")
            render_comparison(asset, args.browser, work, previews)
    if result["failures"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
