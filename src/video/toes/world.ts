// The "Down to the Toes" world (copy of the ep05 spike world): sky + light rig (camera-relative sun frozen per shot) for the outdoor yard, four sets
// (sets.ts: mine, yard, hall, cellar; only the current shot's set is shown) and the cast + effect cards (cast.ts)
// posed per frame. Every animated prop below is a pure function of the frame number.
import * as THREE from "three";
import { staticFile } from "remotion";
import { V, Kit, Ray, sharedMats, lam } from "./build";
import { cloudHD, ctex } from "../kit/paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "../kit/shade";
import { NOINK } from "../kit/ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { SHOTS, camAt, FOREGROUND, FPS, ShotDef, PLACE, Place, EV, smooth } from "./story";
import { sets, SHARED, setGlow } from "./sets";

export const loadKit = async (): Promise<Kit> => ({}); // no GLBs for this short: every prop is procedural
void staticFile;

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** every lens position of the film looking at its subject: centre, sides and top of frame (houses/trees there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

const NOTW = { floors: 0, lean: 0, bend: 0 }; // legacy argument of cast.stage (the Pisa tower state): unused here
const PLACES: Place[] = ["plain", "kitchen", "table"];
type C3 = [number, number, number];
/** fridge door: opens over EV.fridge-10 .. EV.fridge+15 (0 closed .. 1 open); drives door angle, interior glow, floor spill and the night light */
const doorOpen = (f: number) => smooth((f - (EV.fridge - 10)) / 25);
const DOOR_MAX = 1.75;
const FRIDGE_SPILL: C3 = [0.018, 0.024, 0.03];
const bump = (f: number, a: number, b: number) => (f < a || f > b ? 0 : Math.sin(((f - a) / (b - a)) * Math.PI));

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private sets = {} as Record<Place, THREE.Group>;
  private tp: { L: (typeof LIGHTS)["day"]; K: (typeof LOOK)["day"] } | null = null; private probe: THREE.Mesh;
  private door: THREE.Object3D | undefined; private spill: THREE.Mesh | undefined; private marks: THREE.Object3D | undefined;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    void kit;
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    const tpl = sets(sightLines());
    for (const p of PLACES) { const c = tpl[p].clone(true); this.sets[p] = c; R.add(c); }
    this.door = this.sets.kitchen.getObjectByName("fridgeDoor"); this.spill = this.sets.kitchen.getObjectByName("spill") as THREE.Mesh;
    this.marks = this.sets.table.getObjectByName("toothMarks");
    // TONE / CHAR are module-level uniforms shared by both crossfade canvases: a degenerate first-drawn mesh re-applies THIS world's palette right before it renders
    const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    this.probe = new THREE.Mesh(pg, new THREE.MeshBasicMaterial()); this.probe.frustumCulled = false; this.probe.renderOrder = -1000;
    this.probe.onBeforeRender = () => this.applyTone(); R.add(this.probe);
  }

  private applyTone() {
    if (!this.tp) return;
    const { L, K } = this.tp;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: (typeof LIGHTS)["day"]) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  /** free what this world owns (per-world sprite materials, card textures); the shared set geometry and cached materials stay */
  dispose() {
    const shared = sharedMats();
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m === this.probe) m.geometry.dispose(); // every other geometry (sets, card quads) is module-shared with the other canvas
      for (const x of (Array.isArray(m.material) ? m.material : [m.material]) as THREE.Material[]) if (x && !shared.has(x) && !SHARED.has(x)) x.dispose();
    });
    for (const a of this.actors) { a.mat.dispose(); a.dmat.dispose(); }
    for (const x of this.fxs) { x.mat.dispose(); x.soft.dispose(); x.blob.dispose(); }
    this.pool.dispose(); this.sun.shadow.map?.dispose(); this.sun.shadow.dispose();
    this.sky.geometry.dispose(); for (const c of this.clouds) c.geometry.dispose(); // per-world geometry (the sets' are shared)
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** per-frame set animation: pure functions of f */
  private animate(f: number) {
    const k = doorOpen(f);
    if (this.door) this.door.rotation.y = -DOOR_MAX * k;
    setGlow(k);
    if (this.spill) { (this.spill.material as THREE.MeshBasicMaterial).opacity = 0.6 * k; this.spill.visible = k > 0.001; }
    // bite marks fade in over EV.marks with a brief warm red pulse on the grooves and the three bones
    const u = smooth((f - EV.marks[0]) / (EV.marks[1] - EV.marks[0])), pulse = bump(f, EV.marks[0], EV.marks[1] + 16);
    const tm = lam("toothMarks", () => ({})) as THREE.MeshLambertMaterial, mk = lam("fossilMk", () => ({})) as THREE.MeshLambertMaterial;
    tm.opacity = u; tm.emissive.set("#ff3a18"); tm.emissiveIntensity = 2.2 * pulse;
    mk.emissive.set("#ff4a22"); mk.emissiveIntensity = 0.5 * pulse;
    if (this.marks) this.marks.visible = u > 0.001;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1];
    let L = LIGHTS[s.light];
    if (s.light === "night") { // the fridge light is the key: the preset holds the fully-open values, blended over a very dark ambient by the door angle
      const k = doorOpen(f), P0 = LIGHTS.night, mixc = (a: C3, b: C3, u: number): C3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      const dark = P0.shade;
      L = { ...P0, lit: mixc(dark, P0.lit, k), shade: [dark[0] + FRIDGE_SPILL[0] * k, dark[1] + FRIDGE_SPILL[1] * k, dark[2] + FRIDGE_SPILL[2] * k],
        charTint: P0.charTint.map((v) => v * (0.38 + 0.62 * k)) as C3, charShade: P0.charShade * (0.7 + 0.3 * k), sunI: P0.sunI * k };
    }
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- sets ----
    for (const p of PLACES) this.sets[p].visible = p === s.place;
    this.animate(f);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    if (s.place === "table") Rr = 1.6;
    if (s.place === "kitchen") Rr = 3.2;
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    this.tp = { L, K }; this.applyTone();
    const wm = lam("jWater", () => ({})) as THREE.MeshLambertMaterial; // golden: the river takes the peach sky
    wm.color.set(s.light === "golden" ? "#ffd2b0" : "#dfeade"); // dry season: murkier water wm.emissive.set(s.light === "golden" ? "#e08a5a" : "#000000"); wm.emissiveIntensity = s.light === "golden" ? 0.3 : 0;
    // ---- sky, fog, sun disc, clouds (outdoor sets only) ----
    const outdoor = s.place === "plain";
    this.sky.visible = outdoor;
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = s.place === "table" ? 50 : L.fogNear; this.fog.far = s.place === "table" ? 400 : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.visible = outdoor;
      const a = (i / 9) * Math.PI * 2 + 0.3 + t * 0.0006, d = 620 + (i % 3) * 60;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light === "golden" ? "golden" : "day"][i % 4];
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const fwd = V(0, 0, -1).applyQuaternion(cam.quaternion), upv = V(0, 1, 0).applyQuaternion(cam.quaternion);
    const st = stage(id, f, { pos: cam.position, right, fwd, up: upv, sun: sunDir, fov: cam.fov }, NOTW);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set((p.mirror ? -sc2 : sc2) * (p.sx ?? 1), sc2, sc2);
      a.mesh.geometry = p.geo2 ?? a.mesh.geometry;
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft);
      e2.mesh.visible = true;
      e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void FOREGROUND; void PLACE;
    return focus;
  }
}
