# ep06 "Down to the Toes": progress notes
- 2026-11-30 topic picked by Antigravity (Drumheller et al. 2020, Mygatt-Moore bite marks), script v1.1 by Codex (humanizer rules), Antigravity fact-check applied (FACTCHECK.md). User pipeline: agy topic -> Codex script -> Claude build. Straight to final, --concurrency=2.
- Voice: Charon, raw 64.95 s -> prepped 56.66 s (1700 f, 3.97 wps). voice/words.json hand-fixed (An, gnaw it, Mygatt-Moore, Ceratosaurus, zero-length words; "152" and "2,000" kept as numeral captions).
- Voice at `public/toes/voiceover.wav`. Code: `src/video/toes/` copied from `spike/`, composition `ToesShort`. New reusable cards go in `src/video/kit/dinos.ts` (CERATO, ALLO_DEAD).

## Shot plan (30 fps, voice ends 1692, TOTAL 1718)
Places: `plain` (same Morrison floodplain as ep05 but DRY SEASON: river low and narrow, wide pale cracked-mud flats on the bank, ferns browner, a bleached sauropod ribcage far off, the picked-over dead Allosaurus ALLO_DEAD lying on its side near (0,0,1) with bare ribs and one foot stretched toward camera), `kitchen` (night, modern kitchen corner: fridge, tiled wall, a bean-head human in pyjamas from toon.ts), `table` (lab tabletop: two rows of 10 small fossil-bone props each). Lights: `day` (harsh, slightly warm), `night` (kitchen, fridge light only), last two shots `golden`.

1. 0-116 HOOK "An Allosaurus got so hungry it chewed on another Allosaurus's toes." Close: Allosaurus jaw on the dead Allosaurus's foot, chewing (expr chew); on "toes" (~f104) it freezes and glances at camera. FLASH_AT 116.
2. 116-266 "This was about 152 million years ago, in the Late Jurassic, in what is now western Colorado." Wide establishing crane over the dry floodplain: low river, cracked mud, distant ribcage.
3. 266-343 "The river was low and a few carcasses lay out on the floodplain." Low tracking shot along the exposed riverbed, Allosaurus walking (walk cycle) past a bleached ribcage.
4. 343-408 "The Allosaurus lowered its head through the ferns." Allosaurus head pushes through dry ferns toward camera (expr hungry).
5. 408-468 "Most of the meat on the carcass was already gone." ALLO_DEAD close: bare ribs; Allosaurus sniffs, expr neutral -> disappointed (wince) ~f450.
6. 468-536 "It tugged at the foot until its teeth scraped bone." Allosaurus tugs the foot (head back pulls), scrape on "scraped" f516: KICK 516 + small bone-chip/scratch fx.
7. 536-656 kitchen night "At two in the morning, you open the fridge and find one last cold chicken wing behind the mustard." Dark kitchen, fridge door opens ~f565 (light floods, cool white), nearly empty shelves; push in to a lone chicken wing behind a mustard bottle ~f630. XFADE in (place change at f536 is a cut; use hard cut).
8. 656-698 "You gnaw it down to the cartilage." The human in pyjamas gnaws the wing in the fridge light (bean head, deadpan).
9. 698-825 "There's little meat on a toe, so tooth marks there suggest the better cuts were already gone." Match cut wing bone -> dino toe; plain: Allosaurus gnawing the toe; pull back reveals carcass picked bare. 
10. 825-1000 table "About three in ten of the more than 2,000 fossils surveyed at Mygatt-Moore Quarry had bite marks from carnivorous dinosaurs." Row of 10 fossil bones; on "three in ten" (~f835-845) three get grooved tooth marks (dark scratches + small red tint pulse). Slow pan.
11. 1000-1091 "Other dinosaur sites in the comparison had zero to four percent." Second row, all clean (zero marks), camera slides to it; first row soft in the background.
12. 1091-1167 "One of the marked fossils is an Allosaurus toe claw." Hero close: fossil toe claw (curved ungual) with parallel grooves, slow orbit.
13. 1167-1230 "Bites on scraps like that point to scavenging." plain: Allosaurus picking scraps off ALLO_DEAD.
14. 1230-1289 "How the animal died is still an open question." Wide: carcass alone, Allosaurus looks around; deadpan hold.
15. 1289-1380 "Ceratosaurus, or an even bigger meat eater, could have left some of the marks." Ceratosaurus (CERATO, nose horn) steps in (~f1295); then a much bigger shadow slides over both (~f1335, implied larger predator); both look up, expr shock.
16. 1380-1454 "If an Allosaurus did the chewing, that's cannibalism." Allosaurus looks at the dead foot, then at its own foot (same shape) ~f1420, awkward expr (wince/smug). Deadpan.
17. 1454-1510 golden "Food may have been scarce in a dry season." Harsh low sun over cracked mud, heat haze; empty landscape.
18. 1510-1591 golden "Slow burial could also help explain all those marks." Carcass lying out; time-lapse: shadows sweep, sand slowly drifts partway over the bones, dinosaurs pass in silhouette.
19. 1591-1718 golden finale "A carcass lying out on the floodplain gives passing dinosaurs time to keep picking at it." Ceratosaurus picks, leaves; Allosaurus returns to the toe and keeps chewing (callback to hook).

KICKS: 516 (scrape), 1335 (shadow), small one 840 (marks appear).

## Log
- Code copied spike/ -> src/video/toes/, ToesShort registered. 3 Sonnet agents running: kit (CERATO, ALLO_DEAD in kit/dinos.ts), story/cast/fx2d, sets/world/lights. Next: tsc, stills, audio (copy ep05 audio/ + audio_kit), final render --concurrency=2.
- Agents done: kit CERATO/ALLO_DEAD (preview out/kit/dinos-sheet-new.png), story/cast/fx2d (dry groundY, full effect disposal), sets/world/lights (kit/jurassic.ts dry-season option; toes/build.ts re-exports spike/build). tsc clean. Audio: audio/mix.wav -14.0 LUFS, -1.2 dBTP, 1718 f exact (episode SFX in audio/sfx.py). Stills round s1 rendering.
- Stills s1-s5 fixed: chew framing by measurement, shot 15 high cam + darker shadow, shot 16 look-down medium, wing side-on + emissive. Final render started.
- 2026-11-30 DONE: out/toes/final.mp4 (1440x2560, 57.27 s, -14.4 LUFS, -2.2 dBFS). Rendered in one pass at --concurrency=2, no blank frames (luma scan: jumps only at flash 116 and cuts 536/656/825/1091/1167/1591; 536-560 dark kitchen is intended). Delivery pack out/ep06-allosaurus-toes-cartoon/ (mp4, caption.txt, tiktok-post.md). Drive: Dino-series/ep06-allosaurus-toes-cartoon (folder 18q914IBRs4EdK8bC_vjJri7MpqppjEXz): mp4, caption.txt, tiktok-post.md. Not done: Opus look audit, Codex code review, listening pass on the mix.
