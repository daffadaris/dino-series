const svg = document.querySelector("svg");
const controls = new Map(rig.bones.map(bone => [bone.name, svg.querySelector("#" + bone.svgGroup)]));
const surfaces = new Map();
const output = { chromium: navigator.userAgent, samples: 0, contactChecks: 0,
  inheritanceChecks: 0, boundsChecks: 0, weakestOverlap: 1, failures: [] };
const record = (message) => {
  if (output.failures.length < 40 && !output.failures.includes(message)) output.failures.push(message);
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const origin = (node) => new DOMPoint().matrixTransform(node.getCTM());
const matrix = (node) => svg.getCTM().inverse().multiply(node.getCTM());
const restAngle = new Map();
const drawing = [...svg.querySelectorAll("#torso path, #torso ellipse, #torso circle")]
  .filter(shape => !shape.closest("[display=none]") && !shape.closest("[transform='scale(1 0)']"));

for (const element of svg.querySelectorAll("[data-surface]")) {
  if (!(element instanceof SVGPathElement)) continue;
  const name = element.dataset.surface;
  if (!surfaces.has(name)) surfaces.set(name, []);
  surfaces.get(name).push(element);
}
for (const bone of rig.bones) {
  const node = controls.get(bone.name);
  const point = new DOMPoint().matrixTransform(matrix(node));
  if (distance(point, bone.pivot) > 0.01) record("Rest pivot mismatch: " + bone.name);
  const local = (bone.parent ? controls.get(bone.parent).getCTM().inverse() : svg.getCTM().inverse())
    .multiply(node.getCTM());
  restAngle.set(bone.name, Math.atan2(local.b, local.a));
}

function contactCoverage(node, {proximal, distal, radius}) {
  const center = origin(node);
  const fillTest = name => (surfaces.get(name) || []).map(shape => {
    const inverse = shape.getCTM().inverse();
    return point => shape.isPointInFill(point.matrixTransform(inverse));
  });
  const parent = fillTest(proximal);
  const child = fillTest(distal);
  const test = point => parent.some(inside => inside(point)) && child.some(inside => inside(point));
  let hits = 0;
  let tests = 0;
  for (let y = -4; y <= 4; y++) {
    for (let x = -4; x <= 4; x++) {
      if (x * x + y * y > 16) continue;
      const point = new DOMPoint(center.x + x * radius / 4, center.y + y * radius / 4);
      hits += Number(test(point));
      tests++;
    }
  }
  return hits / tests;
}

function inspect(label, rotations) {
  output.samples++;
  for (const [id, control] of controls) control.setAttribute("transform", "rotate(" + (rotations[id] || 0) + ")");
  const canvas = svg.getBoundingClientRect();
  if (drawing.some(shape => {
    const box = shape.getBoundingClientRect();
    return box.left <= canvas.left + 2 || box.right >= canvas.right - 2
        || box.top <= canvas.top + 2 || box.bottom >= canvas.bottom - 2;
  })) record("Canvas clearance: " + label);
  output.boundsChecks++;
  for (const bone of rig.bones) {
    const node = controls.get(bone.name);
    const pivotWrapper = node.parentElement;
    if (distance(origin(node), origin(pivotWrapper)) > 0.01) record("Drifting pivot: " + bone.name);
    const parentMatrix = bone.parent ? controls.get(bone.parent).getCTM() : svg.getCTM();
    const local = parentMatrix.inverse().multiply(node.getCTM());
    const relative = Math.atan2(local.b, local.a);
    const expected = restAngle.get(bone.name) + (rotations[bone.name] || 0) * Math.PI / 180;
    if (Math.abs(Math.sin(relative - expected)) > 0.0001) record("Incorrect joint inheritance: " + bone.name);
    output.inheritanceChecks++;
    if (bone.contact) {
      const overlap = contactCoverage(node, bone.contact);
      output.weakestOverlap = Math.min(output.weakestOverlap, overlap);
      if (overlap < 0.24) record("Insufficient fill overlap at " + bone.name + " (" + overlap.toFixed(2) + "), ");
      output.contactChecks++;
    }
  }
}

for (const [label, pose] of Object.entries(poses)) inspect(label, pose);
for (const bone of rig.bones) {
  const [lo, hi] = bone.rotationLimits;
  for (const angle of new Set([lo, lo / 2, hi / 2, hi])) {
    if (angle) inspect(bone.name + " " + angle + "°", {[bone.name]: angle});
  }
}
document.querySelector("#test-output").textContent = JSON.stringify(output);
