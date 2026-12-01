# ep05 "The Spike That Fit the Wound": progress notes
- 2026-11-30 script v1.1 approved, user: "go straight to final" (no draft). Facts in SCRIPT.md, FACTCHECK.md.
- Voice: Charon, raw 66.6 s -> prepped 58.0 s (4.08 wps). voice/words.json hand-fixed (lunge, thagomizer, 4 zero-length words; "150" kept as numeral caption; narrator says "the new bone").
- User rules (2026-11-30): render on the user's machine; reusable assets so later episodes don't regenerate; save tokens.

## Code layout (reuse)
- `src/video/kit/`: shared, episode-independent modules. Engine copies from bernissart (toon, ink, lensblur, shade, cardshade, paint) + new reusable assets: `dinos.ts` (Stegosaurus, Allosaurus cards with pose params) and `jurassic.ts` (Late Jurassic floodplain pieces: ferns, cycads, conifers, horsetails, river bank). Future dino episodes import these.
- `src/video/spike/`: this episode (story.ts, sets.ts, cast.ts, fx2d.ts, world.ts, build.ts, lights.ts, grade.ts, Spike.tsx, Captions.tsx, words.json). Composition `SpikeShort`.
- Voice at `public/spike/voiceover.wav`. Bernissart stays untouched.

## Shot plan (frames @30 fps, voice ends 1740, TOTAL 1758)
Places: `plain` (Morrison floodplain: river bend, sandy/muddy bank, shallows, fern ground cover, cycads, horsetails, conifers (araucaria-like), NO grass, NO flowers) and `desk` (modern tabletop: cork board, cartoon thumb, thumbtack). Lights: `day`, last shot `golden`.
1. 0-97 hook "An Allosaurus went after lunch and got a hole in its own tail." Allosaurus stalks through ferns, Stegosaurus small in background; ~f66 cut close to the Allosaurus tail base with a spike-hole mark (flash-forward), Allosaurus looks back at it, shocked. White FLASH_AT 97.
2. 97-173 "About 150 million years ago, in the Late Jurassic," wide establishing crane over the floodplain and river bend.
3. 173-295 "an Allosaurus found a Stegosaurus feeding on a floodplain..." Stegosaurus head low chewing ferns (mid); Allosaurus peeks from conifers behind.
4. 295-356 "came in along the riverbank." tracking Allosaurus walking along the bank.
5. 356-390 "With its feet in the shallows," water-level close on feet, ripples/splashes.
6. 390-471 "...close before its shadow fell across the ferns." Allosaurus creeping, Stegosaurus still feeding; shadow edge reaches the ferns.
7. 473-499 "It lunged for the neck." lunge, jaws open. KICK ~492.
8. 499-565 "A mouthful of fern was about as close as it got." Allosaurus jaw shut on ferns (fronds sticking out), Stegosaurus a step aside, looking at it. Deadpan hold.
9. 565-647 "The next lunge carried it past the Stegosaurus's shoulder." wide/high: second lunge overshoots past the shoulder.
10. 647-710 "It swung its tail wide to make the turn." Allosaurus turning, tail sweeping wide.
11. 710-830 "The Stegosaurus swung its own tail, bringing the spikes of the thagomizer around." Stego tail wind-up and swing, spikes leading; close on the 4 spikes ~f780.
12. 830-967 "A spike caught the Allosaurus from below and punched through a piece of bone near the base of its tail." low angle, spike strikes underside of the tail base ~f848 (KICK + burst), hold on impact; Allosaurus shock face.
13. 967-1030 "Luckily, the Allosaurus could still walk away." Allosaurus limps away.
14. 1030-1091 "Unluckily, it had to take the tail with it." stops, looks back at its tail (wince), tail droops.
15. 1091-1157 desk "Press your thumb into cork and you might leave a dent." thumb presses cork, small dent.
16. 1157-1225 "Use the same force on a thumbtack and it goes in." tack pushed in (small KICK ~1205).
17. 1225-1345 "The tiny point puts all that force on a much smaller spot, raising the pressure." force arrows: wide spread under the thumb vs all arrows funnelled into the tack point; point glows on "pressure" ~1325.
18. 1345-1431 "The tail spike focused the force of a swinging tail the same way." match cut tack point -> spike tip on the plain, short replay of the swing.
19. 1431-1567 "The Allosaurus lived long enough for the new bone to grow around the wound, which showed signs of infection." Allosaurus resting; x-ray inset card of the caudal vertebra: hole, new bone ring grows (1460-1510), rough reddish rim on "infection" ~1540.
20. 1567-1652 "One fossil tail bone has a hole that fits a Stegosaurus spike." the vertebra card turns fossil-brown, a ghost spike slides into the hole and fits (~1620).
21. 1652-1758 golden "The next time lunch turned its back, the Allosaurus gave it the whole riverbank." Stegosaurus feeding with its back (tail) toward the Allosaurus; Allosaurus wades in a wide arc to the far bank.

## Log
- Agents (Sonnet): kit/dinos.ts (STEGO, ALLO, poseKey; preview `node scripts/dino-preview.mjs` -> out/kit/dinos-sheet*.png via scripts/cdp-shot.mjs), kit/jurassic.ts + spike/ (3 still rounds s1-s4), audio_kit/ (dsp, instruments, sfx_gen, sfx_dino) + ep05 audio (run with `py`, not `python`: numpy).
- Mix: -14.0 LUFS, -1.2 dBTP, 1758 f exact.
- Final render: 4 blank frames 1651-1654 (render-run flake, stills fine; likely WebGL context churn at the crossfade). Re-rendered 1640-1757 in one piece and spliced (re-encode CRF 16). Shadows differ between runs, so splice only whole shots.
- 2026-11-30 DONE: out/spike/final.mp4 (1440x2560, 58.6 s, -14.3 LUFS, -1.2 dBFS). QA: no black/white/frozen; pops 66, 357, 1432 = cuts; 562 lunge snap; 870 end of hit hold.
- Drive: Dino-series/ep05-stegosaurus-spike-cartoon (folder 1uZ1d2YzJM6-E9IlqTvX-zrYPwK9m2lFw): mp4, caption.txt, tiktok-post.md. Local copies in out/ep05-stegosaurus-spike-cartoon/.
- Not done: Opus look audit, Codex code review. Weak spots: finale ground reads as a flat dark-blue plane, dinos small in wide shots with a lot of empty water in the lower half; f848 hit has no Allosaurus shock face.
- 2026-11-30 v2 (user: fix weak spots): bank cameras low and closer (levee hides most water), warm finale (sun el 17, lifted shade, peach water), hit glides to Allosaurus shock face at ~870-885. Full render dropped f1341-1344 and f1647-end to blank: cause is Chrome running OUT OF MEMORY (segment render error said so; leak = composer passes not disposed on crossfade unmount). Re-rendered 1225-1757 with --concurrency=2, spliced at the shot-17 cut. QA clean (-14.3 LUFS, pops = cuts). Drive: ep05-stegosaurus-spike-cartoon-v2.mp4 next to v1.
- TODO for next episode: dispose composer passes on unmount, or render with --concurrency=2 from the start.
