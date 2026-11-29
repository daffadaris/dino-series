# Production rig definitions

Start with [the design system](../design-system.md) and use each rig JSON alongside the matching static SVG. Set the SVG group's transform to `rotate(angle)` in degrees. The group's enclosing wrapper places its origin at the anatomical joint. Keep the SVG nesting to preserve inherited motion and draw order.

The T. rex generator is `python -B src/production_trex.py`.
