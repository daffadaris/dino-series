// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
import type { Light } from "./story";
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export const LIGHTS: Record<Light, LightPreset> = {
  day: {
    // dry-season sun: higher, harder (darker shade side), warmer
    az: 75, el: 56,
    lit: [1.7, 1.55, 1.27], shade: [0.26, 0.25, 0.31], lift: [0.04, 0.05, 0.09], lambert: 0.3, sideK: 0.82, term: 0.16,
    charTint: [1.0, 0.92, 0.88], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff0d2", sunI: 3.1, sky: "#e6ecf4", ground: "#b49a78", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  // kitchen at night: the fridge interior light is the "sun" (shining from the fridge toward the room, frozen camera-relative
  // az/el). lit/charTint/sunI are the FULLY OPEN values; world.ts blends them in with the door angle over a very dark ambient.
  night: {
    az: 18, el: 7,
    lit: [0.85, 1.05, 1.18], shade: [0.035, 0.033, 0.031], lift: [0.004, 0.005, 0.007], lambert: 0.4, sideK: 0.9, term: 0.35,
    charTint: [0.92, 1.02, 1.1], charShade: 0.62, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.7, 0.8, 1.0],
    blob: [0.3, 0.3, 0.34], actorShadow: false,
    top: "#0a0a0d", hor: "#0a0a0d", skyCurve: [0, 0.5, 0.6], fog: "#09090b", fogNear: 8, fogFar: 40, sunDisc: "#000000",
    sunCol: "#dcefff", sunI: 1.3, sky: "#1c1a18", ground: "#12100e", hemiI: 0.08,
    bias: -0.0004, normalBias: 0.02,
  },
  golden: {
    az: 6, el: 17,
    lit: [1.35, 0.76, 0.44], shade: [0.7, 0.5, 0.52], lift: [0.14, 0.1, 0.16], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#e8b8b0", ground: "#a8806e", hemiI: 0.75,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<Light, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#3b9aa0", mid: "#2a7c9a", far: "#2f5f8a", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.04,
  },
  night: { // no sky in the kitchen (world.ts hides it); values only keep the table complete
    sky: { c: ["#0a0a0d", "#0a0a0d", "#0a0a0d", "#0a0a0d", "#0a0a0d"], e: [0, 3, 8, 16, 40] },
    water: { near: "#101820", mid: "#101820", far: "#101820", crest: "#101820", trough: "#101820", glint: "#101820", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 0.95,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.12, 0.06, 0.02],
    sat: 1.1,
  },
};
