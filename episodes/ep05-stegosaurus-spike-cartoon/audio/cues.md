# The Dinosaurs That Came With Fool's Gold - soundtrack cue sheet (step 8, Sound)

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `public/bernissart/voiceover.wav`, gain only (no EQ, no compression, no pitch). Picture timing read from `src/video/bernissart/story.ts` by `timeline.py`.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 2,889,600 samples = 1806 frames / 30 = 60.200 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.2 LU, max momentary -8.4 LUFS, max short-term -12.0 LUFS
- Stems: voice -14.2 LUFS, music -29.3 LUFS, sfx -32.5 LUFS (voice gain -0.90 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 0.26 dB, active (>0.1 dB) on 0.14 % of samples, >0.5 dB on 0.00 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.2 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.1 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.23 | -12.3 | -26.3 | -33.1 | -25.5 | 13.2 | 13.0 | 7.4 |
| wide | 3.23-5.77 | -13.4 | -28.4 | -34.2 | -27.4 | 14.0 | 13.6 | 10.2 |
| stalk | 5.77-15.77 | -14.1 | -29.6 | -35.1 | -28.6 | 14.4 | 14.6 | 8.1 |
| lunge | 15.77-16.63 | -14.2 | -27.4 | -25.8 | -23.5 | 9.3 | 9.5 | 0.4 |
| fern | 16.63-21.57 | -13.8 | -29.3 | -32.7 | -27.9 | 14.1 | 15.1 | 9.7 |
| tension | 21.57-27.67 | -14.0 | -28.9 | -35.7 | -28.1 | 14.1 | 14.2 | 9.8 |
| hitstop | 27.67-29.00 | -14.1 | -34.0 | -23.6 | -23.4 | 9.3 | 11.3 | 5.6 |
| after | 29.00-32.23 | -15.3 | -31.3 | -37.9 | -30.4 | 15.2 | 15.4 | 11.9 |
| limp | 32.23-36.37 | -14.9 | -30.4 | -34.5 | -28.9 | 14.0 | 14.0 | 8.4 |
| desk | 36.37-44.83 | -14.6 | -30.1 | -31.0 | -28.6 | 14.0 | 13.9 | 8.4 |
| replay | 44.83-47.70 | -14.6 | -30.2 | -34.7 | -29.1 | 14.4 | 15.2 | 11.2 |
| gentle | 47.70-55.07 | -14.3 | -30.3 | -34.0 | -28.8 | 14.5 | 14.2 | 9.5 |
| resolve | 55.07-58.60 | -13.4 | -28.4 | -34.0 | -27.3 | 13.9 | 14.7 | 7.1 |

## Music map (original museum-mystery score in D minor / Dorian, 4/4 at 90 bpm: beat = 20 frames, bar = 80 frames; pizzicato, glockenspiel, low clarinet / bassoon, soft timpani, slow tick)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.0, wide -10.0, stalk -10.5, lunge -9.0, fern -10.5, tension -10.0, hitstop -10.0, after -11.0, limp -10.5, desk -10.5, replay -10.5, gentle -11.0, resolve -10.0. Applied section gains (dB): hook -3.1, wide -4.8, stalk -4.2, lunge -9.4, fern -7.2, tension -8.4, hitstop -8.4, after -4.9, limp -7.6, desk -7.5, replay -4.8, gentle -5.6, resolve -8.4.

Rides (music only, dB):  (none).

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: low clarinet D, sparse D-minor pizzicato; dropped to silence at the white flash (frame 97) |
| 0.00 | 0 | slow woodblock tick (one per beat, 90 bpm), louder in the tension build, cut in the hit-stop |
| 3.23 | 97 | wide Jurassic establishing: airy F-C pizzicato, three vibes notes |
| 5.77 | 173 | sneaky stalk (Allosaurus creeping): staccato Dm-Gm-A7 pizzicato, bassoon tiptoe line, soft timpani from the creep (frame 390) |
| 15.77 | 473 | lunge stab: Dm pizzicato chord + timpani |
| 16.63 | 499 | COMIC STINGER at the fern (frame 499): falling bassoon wah-wah D-A-G-D + glock plink |
| 18.83 | 565 | second lunge stab; deadpan clarinet shrug |
| 21.57 | 647 | TENSION BUILD: Dm-Bb-A7 march, rising pizzicato steps, timpani every eighth from ~frame 770 |
| 28.27 | 848 | HIT-STOP: music cuts dead at the spike (frame 848) and stays silent to frame 870 |
| 29.00 | 870 | aftermath: lone bassoon falling, pad |
| 32.23 | 967 | limp: plodding long-short bassoon steps, sparse pizzicato, sad clarinet sigh (deadpan) |
| 36.37 | 1091 | desk: curious plucky C-F-Am-Dm pizzicato, vibes tune; glock sparkle on the glow (frame 1325) |
| 44.83 | 1345 | replay: match-cut stab, Dm-A7 pizzicato |
| 47.70 | 1431 | gentle: warm pad progression Dm-Bb-F-C, slow vibes, soft clarinet; glock chime on the fit (1620) |
| 55.07 | 1652 | resolve: light F-C-Dm-A7 march, clarinet tune |
| 57.70 | 1731 | BUTTON: D major pizzicato chord + timpani + glock + bassoon, faded by the last frame |

## Listen-proxy checks
- length: 2812800 samples = 58.6000 s (expected 2812800 = 1758/30 s): OK
- sample peak -1.21 dBFS, clipped samples (|x| >= 0.999): 0
- speech p10 voice-vs-bed margin: min 0.4 LU (> 0 required): OK; worst: lunge 0.4, hitstop 5.6, resolve 7.1
- music silent windows (0.25 s, < -60 dBFS) outside the intentional silences: none
- intentional music silences: flash dip (frame 97) and hit-stop 848-870

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.2 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | next word (frames after the picture) | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | bed_plain (bed, integrated) | Jurassic floodplain: wind in conifers, far water, insects, rare far low calls (frames 0-1091) | - | -27 | -27.0 | -41.2 | +0.00 |
| 2 | 0.333 | 10.0 | allo_step | Allosaurus stalks through ferns (big steps) | went (+11) | -13 | -19.0 | -33.2 | -0.30 |
| 3 | 1.000 | 30.0 | fern | ferns brush past | after (+-1) | -22 | -28.0 | -42.2 | +0.30 |
| 4 | 1.133 | 34.0 | allo_step | Allosaurus stalks through ferns (big steps) | lunch (+4) | -13 | -19.0 | -33.2 | -0.10 |
| 5 | 1.933 | 58.0 | allo_step | Allosaurus stalks through ferns (big steps) | a (+1) | -13 | -19.0 | -33.2 | +0.10 |
| 6 | 2.200 | 66.0 | plink | flash-forward: the spike-hole mark pings | hole (+-3) | -17 | -23.0 | -37.2 | +0.00 |
| 7 | 2.600 | 78.0 | allo_gasp | Allosaurus looks back, shocked | own (+-1) | -14 | -20.0 | -34.2 | +0.00 |
| 8 | 2.733 | 82.0 | allo_step | Allosaurus stalks through ferns (big steps) | tail. (+1) | -13 | -19.0 | -33.2 | +0.30 |
| 9 | 3.233 | 97.0 | flash_whoosh | whoosh into the white flash + low whump | About (+0) | -5 | -11.0 | -25.2 | +0.00 |
| 10 | 3.233 | 97.0 | flash_whump | low whump under the flash | About (+0) | -8 | -14.0 | -28.2 | +0.00 |
| 11 | 4.167 | 125.0 | far_call | distant low call over the floodplain | years (+3) | -24 | -30.0 | -44.9 | +0.50 |
| 12 | 6.267 | 188.0 | stego_chew | Stegosaurus tears and chews ferns | found (+4) | -17 | -23.0 | -37.2 | +0.20 |
| 13 | 7.133 | 214.0 | stego_chew | Stegosaurus tears and chews ferns | feeding (+9) | -17 | -23.0 | -37.2 | +0.20 |
| 14 | 7.933 | 238.0 | stego_step | Stegosaurus shifts a foot | a (+-2) | -19 | -25.0 | -39.2 | +0.20 |
| 15 | 8.000 | 240.0 | stego_chew | Stegosaurus tears and chews ferns | a (+-4) | -17 | -23.0 | -37.2 | +0.20 |
| 16 | 8.867 | 266.0 | stego_chew | Stegosaurus tears and chews ferns | North (+2) | -17 | -23.0 | -37.2 | +0.20 |
| 17 | 9.533 | 286.0 | stego_chew | Stegosaurus tears and chews ferns | The (+9) | -17 | -23.0 | -37.2 | +0.20 |
| 18 | 9.567 | 287.0 | bed_river (bed, integrated) | river bed under the bank / shallows / finale (frames 295-473) | - | -30 | -30.0 | -44.2 | +0.00 |
| 19 | 10.000 | 300.0 | allo_step | Allosaurus walks the bank | allosaurus (+-1) | -13 | -19.0 | -33.2 | -0.50 |
| 20 | 10.800 | 324.0 | allo_step | Allosaurus walks the bank | in (+-4) | -13 | -19.0 | -33.2 | +0.00 |
| 21 | 11.600 | 348.0 | allo_step | Allosaurus walks the bank | With (+8) | -13 | -19.0 | -33.2 | +0.50 |
| 22 | 11.933 | 358.0 | splash_step | Allosaurus foot in the shallows | With (+-2) | -11 | -17.0 | -31.2 | -0.20 |
| 23 | 12.333 | 370.0 | drips | water drips off the lifted foot | in (+0) | -26 | -32.0 | -46.2 | +0.30 |
| 24 | 12.600 | 378.0 | splash_step | Allosaurus foot in the shallows | shallows, (+-1) | -11 | -17.0 | -31.2 | +0.20 |
| 25 | 13.133 | 394.0 | allo_creep | Allosaurus creeps (slower, softer steps) | it (+-4) | -17 | -23.0 | -37.2 | +0.50 |
| 26 | 14.000 | 420.0 | allo_creep | Allosaurus creeps (slower, softer steps) | its (+-2) | -17 | -23.0 | -37.2 | +0.10 |
| 27 | 14.867 | 446.0 | allo_creep | Allosaurus creeps (slower, softer steps) | the (+-2) | -17 | -23.0 | -37.2 | -0.30 |
| 28 | 15.000 | 450.0 | fern_shadow | the shadow reaches the ferns: fronds shiver | ferns. (+1) | -17 | -23.0 | -37.2 | +0.10 |
| 29 | 15.767 | 473.0 | lunge_growl | lunge: low growl | It (+0) | -14 | -20.0 | -34.2 | +0.00 |
| 30 | 16.000 | 480.0 | lunge_rush | lunge: body rushing | for (+2) | -17 | -23.0 | -37.2 | +0.00 |
| 31 | 16.367 | 491.0 | jaw_snap | jaws snap shut on nothing (kick 492) | neck. (+0) | -3 | -9.0 | -23.2 | +0.00 |
| 32 | 16.433 | 493.0 | jaw_boom | heavy landing under the snap | neck. (+-2) | -11 | -17.0 | -31.2 | +0.00 |
| 33 | 16.633 | 499.0 | fern_crunch | jaws shut on a mouthful of ferns | A (+0) | -9 | -15.0 | -29.2 | +0.10 |
| 34 | 17.067 | 512.0 | fern_drop | fronds flutter and rain down | of (+3) | -20 | -26.0 | -40.2 | +0.10 |
| 35 | 17.333 | 520.0 | stego_step | Stegosaurus steps aside | fern (+-1) | -12 | -18.0 | -32.2 | -0.30 |
| 36 | 18.000 | 540.0 | stego_grunt | Stegosaurus grunts, unimpressed | as (+-4) | -12 | -18.0 | -32.2 | -0.20 |
| 37 | 18.833 | 565.0 | lunge2_growl | second lunge: growl | The (+0) | -10 | -16.0 | -30.2 | +0.00 |
| 38 | 19.067 | 572.0 | lunge2_rush | second lunge: rush past the shoulder | next (+-2) | -13 | -19.0 | -33.2 | +0.30 |
| 39 | 19.800 | 594.0 | overshoot | the Allosaurus lands past the Stegosaurus | it (+0) | -11 | -17.0 | -31.2 | +0.50 |
| 40 | 20.333 | 610.0 | allo_huff | an annoyed huff | stegosaurus's (+-2) | -20 | -26.0 | -40.2 | +0.50 |
| 41 | 21.567 | 647.0 | tail_whoosh1 | Allosaurus swings its tail wide for the turn | It (+0) | -11 | -17.0 | -31.2 | -0.20 |
| 42 | 21.833 | 655.0 | turn_step | Allosaurus pivots, feet shuffle | swung (+-3) | -15 | -21.0 | -35.2 | -0.30 |
| 43 | 22.400 | 672.0 | turn_step | Allosaurus pivots, feet shuffle | wide (+1) | -15 | -21.0 | -35.2 | -0.13 |
| 44 | 22.967 | 689.0 | turn_step | Allosaurus pivots, feet shuffle | the (+2) | -15 | -21.0 | -35.2 | +0.03 |
| 45 | 23.800 | 714.0 | stego_effort | Stegosaurus winds up with a grunt | The (+-4) | -14 | -20.0 | -34.2 | +0.30 |
| 46 | 24.667 | 740.0 | stego_plant | Stegosaurus plants its feet | its (+1) | -14 | -20.0 | -34.2 | +0.30 |
| 47 | 26.000 | 780.0 | spike_swish | close on the four spikes: swish | spikes (+1) | -17 | -23.0 | -37.2 | +0.30 |
| 48 | 28.200 | 846.0 | spike_hit | spike punches into the tail base (kick 848): wet thunk + bone crack | the (+3) | -2 | -8.0 | -22.2 | +0.00 |
| 49 | 28.267 | 848.0 | swing_build | Stegosaurus tail swing builds (710-830) and peaks at the hit | the (+1) | -9 | -15.0 | -29.2 | +0.30 |
| 50 | 28.400 | 852.0 | hit_yelp | Allosaurus yelps | the (+-3) | -9 | -15.0 | -29.2 | -0.30 |
| 51 | 28.667 | 860.0 | tail_slump | the tail slumps and thumps down | from (+8) | -11 | -17.0 | -31.2 | -0.30 |
| 52 | 29.000 | 870.0 | dust | dust and fern bits settle | from (+-2) | -24 | -30.0 | -44.2 | +0.00 |
| 53 | 30.000 | 900.0 | hurt_growl | pained low growl | a (+3) | -17 | -23.0 | -37.2 | -0.30 |
| 54 | 32.233 | 967.0 | limp_step | Allosaurus limps away (uneven steps) | Luckily, (+3) | -14 | -20.0 | -34.2 | -0.10 |
| 55 | 32.633 | 979.0 | limp_drag | the hurt side drags | the (+1) | -16 | -22.0 | -36.2 | -0.10 |
| 56 | 33.033 | 991.0 | limp_step | Allosaurus limps away (uneven steps) | could (+9) | -14 | -20.0 | -34.2 | +0.10 |
| 57 | 33.433 | 1003.0 | limp_drag | the hurt side drags | could (+-3) | -16 | -22.0 | -36.2 | +0.20 |
| 58 | 33.833 | 1015.0 | limp_step | Allosaurus limps away (uneven steps) | walk (+-3) | -14 | -20.0 | -34.2 | +0.30 |
| 59 | 34.233 | 1027.0 | limp_drag | the hurt side drags | Unluckily, (+3) | -16 | -22.0 | -36.2 | +0.50 |
| 60 | 34.633 | 1039.0 | limp_step | Allosaurus limps away (uneven steps) | it (+8) | -14 | -20.0 | -34.2 | +0.50 |
| 61 | 35.000 | 1050.0 | wince | Allosaurus winces at its tail | it (+-3) | -15 | -21.0 | -35.2 | +0.40 |
| 62 | 35.500 | 1065.0 | droop | the tail droops: soft thump | the (+-1) | -14 | -20.0 | -34.2 | +0.30 |
| 63 | 36.100 | 1083.0 | bed_desk (bed, integrated) | desk: quiet room air + faint hum (frames 1091-1345) | - | -31 | -31.0 | -45.2 | +0.00 |
| 64 | 36.300 | 1089.0 | thumb | thumb presses cork: squeak + soft dent | Press (+2) | -13 | -19.0 | -33.2 | +0.00 |
| 65 | 36.367 | 1091.0 | whoosh_xfade | crossfade into shot 15 (thumb) | Press (+0) | -17 | -23.0 | -37.2 | +0.00 |
| 66 | 37.167 | 1115.0 | cork_release | the thumb lifts off the cork | into (+-3) | -22 | -28.0 | -42.2 | +0.00 |
| 67 | 38.833 | 1165.0 | tack_set | tack set on the cork | the (+-3) | -19 | -25.0 | -39.2 | +0.20 |
| 68 | 39.667 | 1190.0 | tack_poke | thumbtack point pokes in | thumbtack (+-4) | -11 | -17.0 | -31.2 | +0.20 |
| 69 | 39.733 | 1192.0 | tack_push | thumb pushes the tack | and (+8) | -16 | -22.0 | -36.2 | +0.00 |
| 70 | 40.133 | 1204.0 | tack_in | the tack goes in (kick ~1205): tock | and (+-4) | -4 | -10.0 | -24.2 | +0.20 |
| 71 | 40.833 | 1225.0 | arrow | force arrow appears | The (+0) | -21 | -27.0 | -41.2 | -0.40 |
| 72 | 41.000 | 1230.0 | arrow | force arrow appears | tiny (+0) | -20 | -26.0 | -40.2 | -0.20 |
| 73 | 41.167 | 1235.0 | arrow | force arrow appears | point (+5) | -19 | -25.0 | -39.2 | +0.00 |
| 74 | 41.333 | 1240.0 | arrow | force arrow appears | point (+0) | -18 | -24.0 | -38.2 | +0.20 |
| 75 | 41.500 | 1245.0 | arrow | force arrow appears | puts (+1) | -17 | -23.0 | -37.2 | +0.40 |
| 76 | 42.167 | 1265.0 | funnel | arrows funnel into the point: rising sweep | force (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 77 | 44.167 | 1325.0 | ping | pressure ping: the point glows | pressure. (+-2) | -7 | -13.0 | -27.2 | +0.00 |
| 78 | 44.567 | 1337.0 | bed_plain (bed, integrated) | Jurassic floodplain: wind in conifers, far water, insects, rare far low calls (frames 1345-1758) | - | -27 | -27.0 | -41.2 | +0.00 |
| 79 | 44.800 | 1344.0 | match_whoosh | match cut: tack point to spike tip | The (+1) | -10 | -16.0 | -30.2 | +0.00 |
| 80 | 44.833 | 1345.0 | whoosh_xfade | crossfade into shot 18 (replay) | The (+0) | -17 | -23.0 | -37.2 | +0.00 |
| 81 | 46.400 | 1392.0 | replay_swing | replay: tail swing | a (+-4) | -13 | -19.0 | -33.2 | +0.30 |
| 82 | 47.133 | 1414.0 | replay_hit | replay: spike touches the tail (soft) | same (+-1) | -13 | -19.0 | -33.2 | +0.00 |
| 83 | 47.700 | 1431.0 | xray_hum (bed, integrated) | x-ray hum (frames 1431-1652) | - | -30 | -30.0 | -44.2 | +0.00 |
| 84 | 47.767 | 1433.0 | xray_on | x-ray inset scans on | The (+-2) | -12 | -18.0 | -32.2 | +0.00 |
| 85 | 48.667 | 1460.0 | bone_grow | new bone grows around the hole: crystalline shimmer | enough (+0) | -14 | -20.0 | -34.2 | +0.00 |
| 86 | 51.333 | 1540.0 | infection | rough red rim: wet unease | of (+1) | -14 | -20.0 | -34.2 | +0.00 |
| 87 | 53.400 | 1602.0 | ghost_slide | ghost spike slides toward the hole | hole (+-1) | -15 | -21.0 | -35.2 | +0.00 |
| 88 | 53.967 | 1619.0 | fit_click | the spike fits the hole: click | a (+0) | -6 | -12.0 | -26.2 | +0.00 |
| 89 | 54.800 | 1644.0 | bed_river (bed, integrated) | river bed under the bank / shallows / finale (frames 1652-1758) | - | -29 | -29.0 | -43.2 | +0.00 |
| 90 | 55.067 | 1652.0 | whoosh_xfade | crossfade into shot 21 (finale) | The (+0) | -17 | -23.0 | -37.2 | +0.00 |
| 91 | 55.467 | 1664.0 | wade | Allosaurus wades away (splash steps) | time (+-3) | -13 | -19.0 | -33.2 | +0.60 |
| 92 | 55.833 | 1675.0 | stego_chew | Stegosaurus keeps munching | turned (+-3) | -19 | -25.0 | -39.2 | -0.30 |
| 93 | 56.200 | 1686.0 | wade | Allosaurus wades away (splash steps) | back, (+-2) | -14 | -19.7 | -33.9 | +0.35 |
| 94 | 56.667 | 1700.0 | stego_content | a contented grunt | Allosaurus (+-4) | -19 | -25.0 | -39.2 | -0.30 |
| 95 | 56.833 | 1705.0 | stego_chew | Stegosaurus keeps munching | gave (+3) | -19 | -25.0 | -39.2 | -0.30 |
| 96 | 56.933 | 1708.0 | wade | Allosaurus wades away (splash steps) | gave (+0) | -14 | -20.4 | -34.6 | +0.10 |
| 97 | 57.667 | 1730.0 | stego_chew | Stegosaurus keeps munching | - (+0) | -19 | -25.0 | -39.2 | -0.30 |
| 98 | 57.667 | 1730.0 | wade | Allosaurus wades away (splash steps) | - (+0) | -15 | -21.1 | -35.3 | -0.15 |
