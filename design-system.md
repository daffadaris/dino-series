# Relics Revelation character models

The production SVGs are static, transparent, right-facing three-quarter drawings. Keep the source builders in `src/` and use the same drawing helpers as the animated series. The initial canvas is 1000 × 560 SVG units. Other species may use the aspect ratio their silhouette needs. Leave space around the outline for tested poses. Models have independent drawing scales.

## Drawing

Use dark charcoal `#2A1C22` at 3 drawing units for the principal silhouette, with round joins and thinner interior marks. Use a species-specific base colour, a warm highlight from above, a pale underside, a darker far side and restrained regional stripes or osteoderm details. T. rex uses `#7A5C4C` skin and `#DCC8A8` belly. Shapes, fills and outline strokes belong to the anatomy they describe. Leave hidden edges uninked and give the underlying fill enough overlap for motion.

## Rig and export

Each moving node has a stable kebab-case ID. Its wrapper translates to the joint, the node itself takes `rotate(degrees)`, and an inner translation cancels the wrapper for the original drawing coordinates. Nested moving nodes inherit motion from the nearest moving ancestor in the SVG. Artwork behind the torso remains behind it when those joints move. The whole animal moves at `torso`. The chest, abdomen and pelvis are selectable parts of a rigid trunk.

The JSON lists controls in parent-first order. `pivot` is the joint in neutral SVG viewBox coordinates. `localPivot` is the origin to use inside the target group. The SVG's `data-pivot-*` and `data-rest-*` record the same coordinates. Positive rotation is clockwise about the screen Z axis. Limits are tested drawing angles chosen for 2D production. Anatomical left is the near side of the right-facing view. Rigid beaks, horns and armour can be selected and travel with their supporting bones. Flipping the drawing changes its screen orientation, independent of anatomical names.

Articulation passes when browser checks confirm parent transform inheritance, actual fill overlap around every tested joint, and full canvas clearance. Inspect rendered neutral and posed images for seam quality, visible limbs, proportions and silhouette before applying the system to the other species.
