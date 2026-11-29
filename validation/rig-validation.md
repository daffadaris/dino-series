# T. rex rig validation

Chromium 159 evaluated the actual SVG transforms and filled paths. It sampled the two extremes and intervening half-angles for each control, plus neutral, open-jaw, stride and braced poses.

| Check | Result |
|---|---|
| Rotation controls | 29, with the torso as the sole root |
| Pose samples and canvas checks | 118, zero failures |
| Inherited transforms and fixed pivot checks | 3,422 control samples, zero failures |
| Filled joint overlap | 3,304 contact checks, zero failures |
| Weakest contact | 36.7% of the sampled points in the joint disc lay inside both shape fills, against a 24% minimum |

The first iteration exposed a weak jaw hinge, insufficient far-shoulder contact and an exposed mouth-lining shape. The revised rear mandible covers the hinge, the far shoulder sits inside the chest envelope and the lining follows the gums. Distal tail segments tuck their proximal ends into the preceding segment. Review the [open jaw](../previews/tyrannosaurus-rex-open-jaw-and-raised-head.png), [stride and tail](../previews/tyrannosaurus-rex-stride-and-tail-counter-swing.png) and [braced](../previews/tyrannosaurus-rex-braced-stance.png) renders.

This is a screen-plane forward-kinematic rig. Foot planting, full turns, arbitrary combinations of simultaneous limit angles and DCC-specific imports remain outside the tested set. The next gate is user review of the prototype before adopting the rig structure for the other six species.
