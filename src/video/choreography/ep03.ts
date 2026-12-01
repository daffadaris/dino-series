// Episode 03: Spinosaurus — The Dinosaur Science Keeps Rewriting (Skeptic + Paleontologist, 13 turns).
// Two places: the Bahariya tidal riverbank (x ~0) and the scale/timeline clearing (x 16-26).
// Every shot shows what its line says; all cues come from public/audio/transcript.json.
import { Easing } from 'remotion';
import transcript from '../../../public/audio/transcript.json';
import type { CameraKey, CameraShake } from './camera';
import type { ActorSpec } from '../scene/CutoutActor';
import type { PropSpec } from '../scene/Prop';
import type { Badge } from './ep01';

export const FPS = transcript.fps;
/** Establishing beat before the first line, so the opening is not rushed. */
export const VO_START = 30;
export const VO_END = VO_START + transcript.durationInFrames;
/** Tail: a closing beat (surprise Spinosaurus fish-strike, Skeptic recoils) on the golden pull-back. */
export const END_BEAT = VO_END + 16;
export const DURATION = VO_END + 90;
export const WORDS = transcript.words.map((w) => ({
  ...w,
  startFrame: w.startFrame + VO_START,
  endFrame: w.endFrame + VO_START,
}));

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, '');
/** First frame of `word` (or any alias) at or after composition frame `after`. */
export function cue(word: string | string[], after = 0): number {
  const targets = (Array.isArray(word) ? word : [word]).map(norm);
  const hit = WORDS.find((w) => w.startFrame >= after && targets.includes(norm(w.word)));
  if (!hit) throw new Error(`ep03 cue word "${targets.join('|')}" not found after frame ${after}`);
  return hit.startFrame;
}

// --- Turn starts (L1..L13) and word cues, chained sequentially ---
const L1 = VO_START;
const easy = cue('easy', L1);
const L2 = cue('not', easy);
const first = cue('first', L2);
const thirty = cue(['30', 'thirty'], first);
const second = cue('second', thirty);
const L3 = cue('wait', second);
const L4 = cue('the', L3);
const destroyed = cue('destroyed', L4);
const y1944 = cue('1944', destroyed);
const newer = cue('newer', y1944);
const fourteen = cue(['14', 'fourteen'], newer);
const longer = cue('longer', fourteen);
const lookHead = cue('look', longer);
const L5 = cue('hold', lookHead);
const croc = cue('crocodile', L5);
const L6 = cue('long', croc);
const cone = cue(['coneshaped', 'cone'], L6);
const teeth = cue('teeth', cone);
const nostrils = cue('nostrils', teeth);
const sail = cue('sail', nostrils);
const L7 = cue('whoa', sail);
const soChased = cue('so', L7);
const L8 = cue('thats', soChased);
const hindLegs = cue('hind', L8);
const someFours = cue('some', hindLegs);
const allFours = cue('fours', someFours);
const newerTwo = cue('newer', allFours);
const onTwo = cue('two', newerTwo);
const L9 = cue('then', onTwo);
const y2020 = cue('2020', L9);
const tail = cue('tail', y2020);
const paddle = cue('paddle', tail);
const L10 = cue('boom', paddle);
const sharkDino = cue('underwater', L10);
const L11 = cue('not', sharkDino);
const otherStudies = cue('other', L11);
const heron = cue('giant', otherStudies);
const wading = cue('wading', heron);
const snapping = cue('snapping', wading);
const L12 = cue('wait', snapping);
const L13 = cue('honestly', L12);
const spinoClose = cue('spinosaurus', L13);

export const LIGHTING = { late: [L9 - 10, L9 + 24] as [number, number] };

const SKEPTIC_SPEAK: [number, number][] = [
  [L1, L2 - 4], [L3, L4 - 4], [L5, L6 - 4], [L7, L8 - 4], [L10, L11 - 4], [L12, L13 - 4],
];
const PALEO_SPEAK: [number, number][] = [
  [L2, L3 - 4], [L4, L5 - 4], [L6, L7 - 4], [L8, L10 - 4], [L11, L12 - 4], [L13, VO_END],
];

const walkEase = Easing.inOut(Easing.sin);

// Place 1 — Bahariya tidal riverbank (x ~0): Spinosaurus faces right along the estuary; hosts stand in front (z 5.2).
const SPN_A: [number, number, number] = [0.5, 0, -2.6];
const SKP_A: [number, number, number] = [-1.4, 0, 5.2];
const PAL_A: [number, number, number] = [1.8, 0, 5.2];
// Place 2 — Scale & timeline clearing (x 16-26): Spinosaurus & T. rex on a common ground line (scale comparison only).
const PAL_SCALE: [number, number, number] = [18.4, 0, 4.8];
const SPN_SCALE: [number, number, number] = [20.2, 0, -3.5];
const TREX_SCALE: [number, number, number] = [18.8, 0, -6.8];

export const ACTORS: ActorSpec[] = [
  {
    id: 'skp-a', species: 'skeptic', position: SKP_A, visible: [0, DURATION],
    hidden: [[L5, L7 - 1], [L8, L10 - 1], [otherStudies, L12 - 1]],
    speakRanges: SKEPTIC_SPEAK,
    poses: [
      [0, 'point'], [easy, 'smug'], [L3, 'surprised'], [L7, 'happy'], [soChased, 'point'],
      [L10, 'happy'], [L12, 'sad'], [L13, 'surprised'], [END_BEAT, 'scared'],
    ],
    actions: [
      { at: 10, kind: 'hop', dur: 16 }, { at: easy, kind: 'hop', dur: 14 },
      { at: L3, kind: 'recoil', dur: 18 }, { at: L7, kind: 'hop', dur: 16 },
      { at: L10, kind: 'hop', dur: 18 }, { at: sharkDino, kind: 'hop', dur: 14 },
      { at: END_BEAT + 3, kind: 'recoil', dur: 24 },
    ],
    phase: 0.3,
  },
  {
    // Steps right up beside Spinosaurus's elongated snout during L5 ("Hold on... that's a crocodile snout.").
    id: 'skp-snout', species: 'skeptic', position: [7.4, 0, 1.4], flipX: true, visible: [L5, L6 - 1],
    speakRanges: SKEPTIC_SPEAK,
    poses: [[L5, 'surprised'], [croc, 'surprised']],
    actions: [{ at: croc, kind: 'recoil', dur: 16 }],
    phase: 0.7,
  },
  {
    id: 'pal-a', species: 'paleontologist', position: PAL_A, flipX: true, visible: [L2, DURATION],
    hidden: [[first, L11 - 1], [otherStudies, L13 - 1]],
    speakRanges: PALEO_SPEAK,
    poses: [[L2, 'smug'], [L11, 'smug'], [L13, 'happy']],
    actions: [{ at: L2, kind: 'hop', dur: 14 }, { at: L11, kind: 'hop', dur: 14 }, { at: L13, kind: 'hop', dur: 16 }],
    phase: 1.1,
  },
  {
    id: 'spn-a', species: 'spinosaurus', position: SPN_A, visible: [0, DURATION],
    moves: [
      { f: 0, pos: SPN_A },
      { f: L7, pos: SPN_A },
      { f: L8 - 2, pos: [1.5, 0, -2.6], ease: walkEase }, // strides along the riverbank during L7
      { f: L8, pos: [0.5, 0, -2.6] },
    ],
    poses: [
      [0, 'default'], [L5, 'smug'], [L6, 'mouth'], [nostrils, 'default'],
      [L7, 'walk'], [L8, 'default'], [someFours, 'quadruped'], [onTwo, 'default'],
      [L9, 'smug'], [otherStudies, 'default'], [snapping, 'strike'],
      [L12, 'default'], [spinoClose, 'smug'], [END_BEAT, 'strike'],
    ],
    actions: [
      { at: teeth, kind: 'pivot', dur: 18 },
      { at: someFours, kind: 'lunge', dur: 22 },
      { at: onTwo, kind: 'stomp', dur: 18 },
      { at: snapping, kind: 'lunge', dur: 24 },
      { at: END_BEAT, kind: 'lunge', dur: 26 },
    ],
    phase: 0.9,
  },
  {
    // Paleontologist at Place 2 (Scale & Timeline clearing) during L2 and L4.
    id: 'pal-scale', species: 'paleontologist', position: PAL_SCALE, visible: [first, L5 - 1],
    hidden: [[L3, L4 - 1], [fourteen, L5 - 1]],
    speakRanges: PALEO_SPEAK,
    poses: [[first, 'eureka'], [second, 'smug'], [L4, 'sad'], [newer, 'eureka']],
    actions: [{ at: first, kind: 'hop', dur: 14 }, { at: newer, kind: 'hop', dur: 16 }],
    phase: 0.5,
  },
  {
    // Spinosaurus at Place 2 for the 30-MYA gap and the 14 m vs 12 m size comparison.
    id: 'spn-scale', species: 'spinosaurus', position: SPN_SCALE, visible: [first, L5 - 1],
    hidden: [[L3, L4 - 1]],
    poses: [[first, 'default'], [fourteen, 'smug'], [lookHead, 'mouth']],
    actions: [{ at: fourteen, kind: 'stomp', dur: 18 }],
    phase: 0.2,
  },
  {
    // T. rex cameo at Place 2 — strictly labelled SIZE COMPARISON ONLY (30 MYA apart).
    id: 'trex-scale', species: 'trex', position: TREX_SCALE, flipX: true, visible: [first, lookHead - 1],
    hidden: [[second, fourteen - 1]],
    moves: [
      { f: first, pos: TREX_SCALE },
      { f: thirty + 12, pos: [14.5, 0, -6.8], ease: walkEase }, // steps away on "30 million years apart"
      { f: fourteen - 1, pos: [18.8, 0, -6.8] },
    ],
    poses: [[first, 'default'], [fourteen, 'surprised'], [longer, 'sad']],
    actions: [{ at: fourteen, kind: 'recoil', dur: 18 }],
    phase: 1.4,
  },
];

export const PROPS: PropSpec[] = [
  {
    // L4 ("destroyed in 1944"): Stromer's lost 1915 holotype spines & jaw on a fossil slab behind Paleontologist.
    id: 'spino-holotype', file: 'spino-holotype-skeleton', size: [920, 460], mpp: 0.0044, anchor: [460, 424],
    visible: [L4, newer - 1],
    keys: [{ f: L4, pos: [18.3, 0, 2.0] }],
    rings: [
      { px: [324, 152], r: 54, at: destroyed, until: newer - 2 },
      { px: [744, 326], r: 50, at: y1944, until: newer - 2 },
    ],
  },
  {
    // L6 ("straight cone-shaped teeth for gripping fish"): prehistoric fish leaping right beside Spinosaurus's open jaws.
    id: 'fish-l6', file: 'bahariya-fish', size: [560, 280], mpp: 0.0021, anchor: [280, 140],
    visible: [cone, nostrils - 2],
    keys: [
      { f: cone, pos: [7.2, 2.7, -2.1], rot: 0.4 },
      { f: teeth + 6, pos: [7.0, 3.45, -2.2], rot: 0.08, ease: Easing.out(Easing.quad) },
      { f: nostrils - 2, pos: [7.1, 3.15, -2.2], rot: -0.22, ease: Easing.in(Easing.quad) },
    ],
  },
  {
    // L9 ("tall spines top and bottom, shaped like a paddle"): 2020 paddle-tail skeleton (FSAC-KK 11888) with upper & lower rings.
    id: 'spino-tail-fossil', file: 'spino-tail-skeleton', size: [960, 360], mpp: 0.0052, anchor: [480, 186],
    visible: [tail, L10 - 1],
    keys: [
      { f: tail, pos: [-3.9, 0.75, -1.6] },
      { f: tail + 10, pos: [-3.9, 1.15, -1.6], ease: Easing.out(Easing.cubic) },
    ],
    rings: [
      { px: [584, 72], r: 44, at: tail + 8, until: L10 - 2 },
      { px: [584, 278], r: 44, at: tail + 18, until: L10 - 2 },
    ],
  },
  {
    // L11 ("more like a giant heron, wading the shallows"): explainer heron wading beside towering Spinosaurus.
    id: 'heron-comp', file: 'heron', size: [480, 620], mpp: 0.0034, anchor: [240, 594],
    visible: [heron, L12 - 1],
    keys: [
      { f: heron, pos: [6.4, -0.35, -0.6] },
      { f: heron + 10, pos: [6.4, 0, -0.6], ease: Easing.out(Easing.back(1.4)) },
    ],
  },
  {
    // L11 ("and snapping up fish"): fish arcs out of the river into Spinosaurus's strike jaws, then vanishes on the bite!
    id: 'fish-l11', file: 'bahariya-fish', size: [560, 280], mpp: 0.0025, anchor: [280, 140],
    visible: [wading + 4, snapping + 8],
    keys: [
      { f: wading + 4, pos: [9.0, 0.3, -2.0], rot: 0.55 },
      { f: snapping - 2, pos: [8.2, 2.75, -2.2], rot: 0.12, ease: Easing.out(Easing.quad) },
      { f: snapping + 8, pos: [7.55, 2.95, -2.35], rot: -0.18, ease: Easing.in(Easing.quad) },
    ],
  },
  {
    // Closing surprise beat: a final fish leaps out of the estuary right into Spinosaurus's closing strike!
    id: 'fish-end', file: 'bahariya-fish', size: [560, 280], mpp: 0.0026, anchor: [280, 140],
    visible: [END_BEAT - 14, END_BEAT + 6],
    keys: [
      { f: END_BEAT - 14, pos: [9.3, 0.25, -2.0], rot: 0.58 },
      { f: END_BEAT - 2, pos: [8.3, 2.8, -2.2], rot: 0.1, ease: Easing.out(Easing.quad) },
      { f: END_BEAT + 6, pos: [7.6, 2.95, -2.35], rot: -0.2, ease: Easing.in(Easing.quad) },
    ],
  },
];

// --- Camera: smooth glides within each place; cut when changing place or snapping to a reaction ---
const glide = Easing.inOut(Easing.cubic);
const drift = Easing.inOut(Easing.sin);

export const CAMERA: CameraKey[] = [
  // L1 "Spinosaurus?": wide Bahariya tidal riverbank, Skeptic in front, full Spinosaurus behind
  { f: 0, pos: [0.6, 3.2, 19.6], target: [0.8, 2.5, -2.5], fov: 46 },
  { f: easy - 1, pos: [0.4, 3.0, 18.2], target: [0.7, 2.4, -2.5], fov: 45, ease: drift },
  // "Easy. Just a bigger T. rex with a sail.": Skeptic medium
  { f: easy, pos: [-1.4, 1.65, 9.0], target: [-1.4, 1.5, 5.2], fov: 34, cut: true },
  { f: L2 - 1, pos: [-1.4, 1.65, 8.5], target: [-1.4, 1.5, 5.2], fov: 33, ease: drift },

  // L2 "Not even close.": Paleontologist medium
  { f: L2, pos: [1.8, 1.65, 9.0], target: [1.8, 1.5, 5.2], fov: 34, cut: true },
  { f: first - 1, pos: [1.8, 1.65, 8.7], target: [1.8, 1.5, 5.2], fov: 33, ease: drift },
  // "First, they lived about 30 million years apart. Second, scientists keep rewriting...": Place 2
  { f: first, pos: [19.4, 2.6, 14.2], target: [19.8, 2.4, -3.5], fov: 44, cut: true },
  { f: second, pos: [18.6, 1.85, 9.8], target: [18.6, 1.65, 4.8], fov: 36, ease: glide },
  { f: L3 - 1, pos: [18.6, 1.85, 9.3], target: [18.6, 1.65, 4.8], fov: 35, ease: drift },

  // L3 "Wait—why? Don't we have a skeleton?": Skeptic snap close-up
  { f: L3, pos: [-1.4, 1.72, 7.6], target: [-1.4, 1.62, 5.2], fov: 30, cut: true },
  { f: L4 - 1, pos: [-1.4, 1.72, 7.2], target: [-1.4, 1.62, 5.2], fov: 30, ease: drift },

  // L4 "The first one was destroyed in 1944... About 14 meters—longer than T. rex—but look at that head."
  { f: L4, pos: [18.4, 1.8, 11.4], target: [18.3, 1.5, 3.2], fov: 39, cut: true },
  { f: newer - 1, pos: [18.4, 1.8, 10.6], target: [18.3, 1.5, 3.2], fov: 38, ease: drift },
  { f: fourteen, pos: [19.8, 3.6, 21.8], target: [19.8, 2.9, -4.8], fov: 48, ease: glide },
  { f: lookHead - 1, pos: [19.8, 3.5, 21.0], target: [19.8, 2.9, -4.8], fov: 47, ease: drift },
  { f: lookHead, pos: [25.8, 4.1, 2.4], target: [25.6, 4.0, -3.5], fov: 35, ease: glide },
  { f: L5 - 1, pos: [25.8, 4.1, 2.0], target: [25.6, 4.0, -3.5], fov: 34, ease: drift },

  // L5 "Hold on... that's a crocodile snout.": Bahariya riverbank, Skeptic right beside Spinosaurus's snout
  { f: L5, pos: [6.4, 2.5, 9.4], target: [6.3, 2.6, -1.2], fov: 40, cut: true },
  { f: L6 - 1, pos: [6.3, 2.6, 8.8], target: [6.2, 2.65, -1.3], fov: 39, ease: drift },

  // L6 "Long, narrow jaws, straight cone-shaped teeth... nostrils set back, and sail spines over 1.5 m tall."
  { f: L6, pos: [6.4, 3.9, 3.3], target: [6.3, 3.85, -2.6], fov: 36, ease: glide },
  { f: nostrils, pos: [5.6, 4.1, 3.0], target: [5.5, 4.05, -2.6], fov: 35, ease: glide },
  { f: sail, pos: [1.6, 4.2, 7.6], target: [1.1, 3.7, -2.6], fov: 42, ease: glide },
  { f: L7 - 1, pos: [1.2, 4.2, 7.4], target: [1.0, 3.7, -2.6], fov: 42, ease: drift },

  // L7 "Whoa—giant river monster! So it chased fish underwater?": wide riverbank reaction
  { f: L7, pos: [-0.8, 2.4, 12.8], target: [0.0, 2.2, -1.5], fov: 42, cut: true },
  { f: L8 - 1, pos: [-0.5, 2.4, 12.2], target: [0.2, 2.2, -1.5], fov: 41, ease: drift },

  // L8 "That's the debate. Its hind legs were weirdly short... all fours... balance it on two."
  { f: L8, pos: [1.1, 1.85, 6.8], target: [0.8, 1.7, -2.6], fov: 40, ease: glide },
  { f: someFours, pos: [2.5, 2.4, 16.4], target: [2.4, 2.0, -2.6], fov: 45, ease: glide },
  { f: L9 - 1, pos: [2.2, 2.4, 15.8], target: [2.1, 2.1, -2.6], fov: 45, ease: drift },

  // L9 "Then in 2020, researchers found the tail... tall spines top and bottom, shaped like a paddle."
  { f: L9, pos: [-3.6, 2.1, 8.6], target: [-3.8, 1.9, -2.2], fov: 42, ease: glide },
  { f: paddle, pos: [-3.9, 1.9, 7.6], target: [-3.9, 1.75, -2.0], fov: 40, ease: glide },
  { f: L10 - 1, pos: [-3.9, 1.9, 7.3], target: [-3.9, 1.75, -2.0], fov: 40, ease: drift },

  // L10 "Boom! Case closed! Underwater shark-dino!": energetic Skeptic close-up
  { f: L10, pos: [-1.2, 1.48, 7.6], target: [-1.4, 1.68, 5.2], fov: 32, cut: true },
  { f: L11 - 1, pos: [-1.2, 1.48, 7.2], target: [-1.4, 1.68, 5.2], fov: 31, ease: drift },

  // L11 "Not quite. Other studies say... giant heron, wading the shallows and snapping up fish."
  { f: L11, pos: [1.8, 1.65, 8.8], target: [1.8, 1.5, 5.2], fov: 34, cut: true },
  { f: otherStudies, pos: [4.2, 3.0, 15.2], target: [4.0, 2.7, -2.5], fov: 45, ease: glide },
  { f: snapping, pos: [5.0, 3.0, 14.4], target: [4.9, 2.7, -2.4], fov: 45, ease: glide },
  { f: L12 - 1, pos: [5.0, 3.0, 14.0], target: [4.9, 2.7, -2.4], fov: 44, ease: drift },

  // L12 "Wait... so river shark, or giant wading bird?": exasperated Skeptic close-up
  { f: L12, pos: [-1.4, 1.65, 7.8], target: [-1.4, 1.55, 5.2], fov: 31, cut: true },
  { f: L13 - 1, pos: [-1.4, 1.65, 7.4], target: [-1.4, 1.55, 5.2], fov: 31, ease: drift },

  // L13 "Honestly? Check back next year. Spinosaurus never stays still.": golden wide pull-back + surprise strike
  { f: L13, pos: [0.8, 3.2, 18.6], target: [0.8, 2.5, -2.5], fov: 46, cut: true },
  { f: DURATION, pos: [0.8, 4.0, 21.4], target: [0.8, 2.4, -2.5], fov: 46, ease: drift },
];

export const CAMERA_SHAKES: CameraShake[] = [
  { at: fourteen, strength: 0.11, dur: 12 },
  { at: onTwo, strength: 0.1, dur: 10 },
  { at: snapping, strength: 0.15, dur: 14 },
  { at: END_BEAT, strength: 0.16, dur: 14 },
];

export const BADGES: Badge[] = [
  { text: '30 MYA APART', at: thirty, until: second - 3, anchor: [20.2, 4.9, -3.5], hot: true },
  { text: 'CONSTANT REDESIGN', at: second, until: L3 - 4, anchor: [18.6, 2.8, 4.8] },
  { text: '1944: HOLOTYPE LOST', at: y1944, until: newer - 2, anchor: [18.4, 2.7, 4.8], hot: true },
  { text: 'SIZE COMPARISON ONLY', at: fourteen, until: lookHead - 3, anchor: [20.2, 1.6, -3.5] },
  { text: '~14 m vs 12 m', at: longer, until: lookHead - 3, anchor: [20.2, 5.4, -3.5], hot: true },
  { text: '1.6 m SKULL', at: croc, until: L6 - 3, anchor: [6.4, 4.4, -2.6] },
  { text: 'CONICAL TEETH', at: cone, until: nostrils - 3, anchor: [6.6, 4.4, -2.6], hot: true },
  { text: 'REAR NOSTRILS', at: nostrils, until: sail - 3, anchor: [5.5, 4.35, -2.6] },
  { text: '1.65 m+ SPINES', at: sail, until: L7 - 4, anchor: [1.0, 5.1, -2.6], hot: true },
  { text: 'SHORT HIND LEGS', at: hindLegs, until: someFours - 3, anchor: [0.8, 2.5, -2.6] },
  { text: '2014: QUADRUPED?', at: allFours, until: newerTwo - 3, anchor: [0.9, 3.8, -2.6], hot: true },
  { text: '2022: BIPED', at: onTwo, until: L9 - 3, anchor: [0.8, 3.8, -2.6] },
  { text: '2020 FIND', at: y2020, until: tail - 2, anchor: [-3.4, 3.3, -2.6] },
  { text: 'PADDLE TAIL', at: paddle, until: L10 - 4, anchor: [-4.1, 3.1, -2.6], hot: true },
  { text: 'SHARK-DINO?!', at: sharkDino, until: L11 - 4, anchor: [-1.4, 2.5, 5.2], hot: true },
  { text: 'WADING HERON?', at: heron, until: L12 - 4, anchor: [2.6, 5.0, -2.6], hot: true },
  { text: 'SWIMMER vs WADER', at: L12, until: L13 - 4, anchor: [-1.4, 2.5, 5.2] },
  { text: 'DEBATE: STILL OPEN', at: spinoClose, until: DURATION - 12, anchor: [0.5, 5.1, -2.6], hot: true },
];

/** Comic glint on the conical teeth during the snout close-up. */
export const GLINT = { at: teeth, anchor: [7.0, 3.85, -2.6] as [number, number, number] };

// SFX at -10..-6 dB peak, unducked, 2 frames early (ANIMATION_GUIDE.md:149).
export const SFX: { file: string; at: number }[] = [
  { file: 'whoosh', at: 4 }, { file: 'pop', at: easy },
  { file: 'whoosh', at: L2 }, { file: 'paper-snap', at: thirty }, { file: 'pop', at: second },
  { file: 'pop', at: L3 },
  { file: 'whoosh', at: L4 }, { file: 'paper-snap', at: y1944 }, { file: 'stomp-thud', at: fourteen }, { file: 'whoosh', at: lookHead },
  { file: 'pop', at: L5 },
  { file: 'shing', at: GLINT.at }, { file: 'pop', at: nostrils }, { file: 'shing', at: sail },
  { file: 'whoosh', at: L7 }, { file: 'pop', at: L7 + 12 },
  { file: 'paper-snap', at: hindLegs }, { file: 'paper-snap', at: allFours }, { file: 'stomp-thud', at: onTwo },
  { file: 'whoosh', at: L9 }, { file: 'shing', at: paddle },
  { file: 'pop', at: L10 },
  { file: 'paper-snap', at: L11 }, { file: 'paper-snap', at: heron }, { file: 'jaw-crunch', at: snapping },
  { file: 'pop', at: L12 },
  { file: 'whoosh', at: L13 }, { file: 'jaw-crunch', at: END_BEAT }, { file: 'stomp-thud', at: END_BEAT + 2 },
].map((s) => ({ ...s, at: Math.max(0, s.at - 2) }));

/** Ambient bed: one day loop for the whole episode. */
export const BED: { file: string; from: number; to: number }[] = [{ file: 'bed-day', from: 0, to: DURATION }];
