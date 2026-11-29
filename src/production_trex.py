"""Export the Relics Revelation T. rex from the series drawing."""
import json
import math
from pathlib import Path
import re
import xml.etree.ElementTree as ET

import dinokit as kit
import sp_trex as trex

ROOT = Path(__file__).resolve().parents[1]
CHARACTER = "tyrannosaurus-rex"
SVG_NS = "http://www.w3.org/2000/svg"

# Rotation limits describe this cutout. Contact IDs name the visible flesh pieces
# around each joint, even where SVG stacking puts those pieces in sibling groups.
CONTROLS = {
    "act": ("torso", (-6, 6), "Whole animal rotates over the pelvis."),
    "tail": ("tail-base", (-9, 9), "Muscular base at the pelvis.", "pelvis", "tail-base", 8),
    "tail-2": ("tail-middle", (-11, 11), "Bends with the base.", "tail-base", "tail-middle", 6),
    "tail-3": ("tail-tip", (-13, 13), "Distal follow-through.", "tail-middle", "tail-tip", 4),
    "neck": ("neck", (-8, 8), "Pitch at the cervicothoracic joint.", "chest", "neck", 8),
    "head": ("head", (-10, 10), "Pitch at the back of the cranium.", "neck", "skull", 6),
    "jaw": ("lower-jaw", (0, 32), "Clockwise opening about the rear jaw hinge.", "skull", "lower-jaw", 5),
}

for side, anatomical_side in (("far", "right"), ("near", "left")):
    arm, forearm, hand = (f"{anatomical_side}-{part}" for part in ("upper-arm", "forearm", "hand"))
    thigh, shin, foot = (f"{anatomical_side}-{part}" for part in ("thigh", "lower-leg", "foot"))
    CONTROLS.update({
        f"arm-{side}": (arm, (-16, 22), "Short shoulder excursion.", "chest", arm, 4),
        f"forearm-{side}": (forearm, (-18, 20), "Elbow flexes in screen plane.", arm, forearm, 3),
        f"hand-{side}": (hand, (-10, 12), "Palm faces inward.", forearm, hand, 2),
        f"leg-{side}": (thigh, (-18, 18), "Femur swings from the hip.", "pelvis", thigh, 8),
        f"shin-{side}": (shin, (-20, 23), "Knee flexion.", thigh, shin, 6),
        f"foot-{side}": (foot, (-20, 17), "Elevated ankle above the weight-bearing digits.", shin, foot, 4),
    })
    for index in range(1, 3):
        name = f"{anatomical_side}-finger-{index}"
        CONTROLS[f"finger-{side}-{index}"] = (name, (-10, 10), "One of two functional manual digits.", hand, name, 1)
    for index in range(1, 4):
        name = f"{anatomical_side}-toe-{index}"
        CONTROLS[f"toe-{side}-{index}"] = (name, (-10, 12), "Weight-bearing digit.", foot, name, 2)


def production_drawing():
    """Make the skull and maxilla selectable and move the head on its own joint."""
    above = trex.HF.pts
    # The shapes share the cheek region. The maxilla contributes the complete
    # snout outline while the cranium contributes the brow and rear skull.
    maxilla = trex.SKULL[5:17] + [(0.21, 0.0), (0.26, 0.49), (0.42, 0.74)]
    skull = trex.SKULL[:7] + [(0.76, 0.59), (0.63, 0.15), (0.32, 0.03)] + trex.SKULL[16:]
    skull_art = trex.part(above(skull), light=True, skip=(0, 5, 6, 7, 8, 9, 10, 11))
    jaw_art = trex.part(above(maxilla), light=True, skip=(11, 12, 13, 14))
    head = trex.SKULL_G.replace(
        trex.part(above(trex.SKULL), light=True, skip=(0, 17), seam=(1,), seam_op=0.3),
        skull_art,
        1,
    ).replace('class="tr-upper-jaw">', 'class="tr-upper-jaw">' + jaw_art, 1)
    joint = trex.HF(-0.1, 0.46)
    # Extend the rear mandible inside the cheek so the hinge sits in shared
    # flesh. The dark lining tapers into the lower gum and stays in the gape.
    mandible = [(-0.21, 0.12), (0.025, 0.095)] + trex.LOWER_JAW[1:]
    jaw_lining = [(-0.13, 0.005), (0.12, 0.115), (0.47, 0.105),
                  (0.88, 0.072), (1.32, 0.065), (1.38, 0.016), (0.2, -0.025)]
    lower = kit.piv(
        "jaw", "tr-jaw", *trex.HF(*trex.JAW_HINGE),
        kit.path(kit.smooth(above(jaw_lining))[0], "#4A2226")
        + trex.tooth_row("teeth-lower", trex.LOWER_TEETH, 0.03, down=False)
        + trex.part(above(mandible), skip=(0, 1, 11, 12),
                    belly=kit.smooth(above([(0.06, -0.37), (0.6, -0.3), (1.18, -0.15),
                                           (1.31, -0.135), (1.02, -0.225), (0.31, -0.415)]))[0]),
    )
    head = kit.piv("head", "tr-head", *joint, trex.MOUTH
                   + trex.tooth_row("teeth-upper", trex.UPPER_TEETH, 0.03, down=True) + lower + head)
    placement = trex.HEAD.split(">", 1)[0] + ">"
    neck = trex.NECK.replace(trex.HEAD, placement + head + "</g>", 1)
    tail = kit.segmented(trex.LOOK, trex.TAIL_SPINE, [0, 0.33, 0.66, 1.0],
                         ["tail", "tail-2", "tail-3"], 0.35 * trex.S, [4, 4, 3],
                         tip_cap=0.4, joint_cap=0.5, tight_joints=True, tuck_overlap=True)
    drawing = (trex.hind_leg("far", offset=(0.53, 0.16))
               + trex.arm("far", offset=(0.035, 0.11)) + tail + neck + trex.BODY
               + trex.hind_leg("near") + trex.arm("near") + trex._guide())
    return kit.piv("act", "tr-act", *trex.F(*trex.HIP), drawing)


def svg_tag(name):
    return f"{{{SVG_NS}}}{name}"


def local_numbers(transform):
    match = re.fullmatch(r"translate\(([-\d.]+) ([-\d.]+)\)", transform)
    if not match:
        raise ValueError(f"Missing pivot wrapper: {transform}")
    return tuple(map(float, match.groups()))


def export():
    w, h = trex.SPEC["viewbox"]
    svg = ET.fromstring(f'<svg xmlns="{SVG_NS}" viewBox="0 0 {w} {h}" width="{w}" height="{h}"'
                        f' role="img"><title>Tyrannosaurus rex · Crushing Wedge</title>'
                        f'{trex.LOOK.defs()}{production_drawing()}</svg>')
    bones = []
    definitions = svg.find(svg_tag("defs"))
    renamed = {"body": "trunk", "eye-near": "eye-left", "eye-far": "eye-right"}
    for side, anatomical_side in (("near", "left"), ("far", "right")):
        renamed.update({
            f"upper-arm-{side}": f"{anatomical_side}-upper-arm-flesh",
            f"thigh-{side}": f"{anatomical_side}-thigh-flesh",
            f"toe-{side}-0": f"{anatomical_side}-hallux",
        })

    def visit(node, xml_parent=None, bone_parent=None, placement=None, owner=None):
        original = node.get("id")
        if original in CONTROLS:
            name, limits, notes, *contact = CONTROLS[original]
            x, y = local_numbers(xml_parent.get("transform", ""))
            if placement:
                tx, ty, angle = placement
                x, y = math.cos(angle) * x - math.sin(angle) * y + tx, math.sin(angle) * x + math.cos(angle) * y + ty
            x, y = round(x, 3), round(y, 3)
            node.attrib.update({
                "id": name, "transform": "rotate(0)",
                "data-pivot-x": "0", "data-pivot-y": "0",
                "data-rest-x": str(x), "data-rest-y": str(y),
            })
            bone = dict(name=name, parent=bone_parent, svgGroup=name, pivot=dict(x=x, y=y),
                        localPivot=dict(x=0, y=0), rotationLimits=list(limits), axis="z", notes=notes)
            if contact:
                proximal, distal, radius = contact
                bone["contact"] = dict(proximal=proximal, distal=distal, radius=radius)
            bones.append(bone)
            bone_parent = owner = name
        elif original in renamed:
            node.set("id", renamed[original])
            if not original.startswith(("upper-arm-", "thigh-")):
                owner = renamed[original]
        elif original in {"chest", "pelvis", "abdomen", "skull", "upper-jaw"}:
            owner = original

        transform = node.get("transform", "")
        placed = re.fullmatch(r"translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)", transform)
        if placed:
            tx, ty, angle = map(float, placed.groups())
            placement = tx, ty, math.radians(angle)
        if node.get("class") == "tr-eyelid":
            node.set("transform", "scale(1 0)")
        if original in {"tail", "tail-2", "tail-3", "abdomen"}:
            art = node[0] if original != "abdomen" else node
            skin = next(part for part in art if part.get("fill") == kit.SKIN)
            clip_id = f"{owner}-markings-clip"
            clip = ET.SubElement(definitions, svg_tag("clipPath"), id=clip_id)
            ET.SubElement(clip, svg_tag("path"), d=skin.get("d"))
            for part in art:
                if part.get("fill") == trex.LOOK.belly or (
                    part.tag == svg_tag("g") and part.get("opacity") is not None
                ):
                    part.set("clip-path", f"url(#{clip_id})")
        if node.get("fill") == kit.SKIN:
            node.set("fill", trex.LOOK.skin)
            if owner:
                node.set("data-surface", owner)
        for child in node:
            visit(child, node, bone_parent, placement, owner)

    visit(svg)
    ET.register_namespace("", SVG_NS)
    ET.indent(svg)
    (ROOT / "svg" / f"{CHARACTER}.svg").write_bytes(ET.tostring(svg, encoding="utf-8", xml_declaration=True) + b"\n")
    (ROOT / "rigging" / f"{CHARACTER}-rig.json").write_text(
        json.dumps(dict(schemaVersion=1, character=CHARACTER, viewBox=[0, 0, w, h], bones=bones), indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    export()
