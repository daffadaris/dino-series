# Down to the Toes - soundtrack cue sheet (step 8, Sound)

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `public/toes/voiceover.wav`, gain only (no EQ, no compression, no pitch). Picture timing read from `src/video/toes/story.ts` by `timeline.py`.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 2,748,800 samples = 1718 frames / 30 = 57.267 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 1.7 LU, max momentary -9.5 LUFS, max short-term -12.5 LUFS
- Stems: voice -14.2 LUFS, music -29.6 LUFS, sfx -33.3 LUFS (voice gain -0.65 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 0.34 dB, active (>0.1 dB) on 0.32 % of samples, >0.5 dB on 0.00 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.7 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.0 LUFS
    LRA high:  -13.3 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.87 | -13.1 | -27.1 | -30.8 | -25.6 | 12.5 | 12.7 | 9.0 |
| wide | 3.87-8.87 | -13.9 | -28.9 | -38.6 | -28.5 | 14.6 | 14.6 | 11.7 |
| walk | 8.87-11.43 | -13.1 | -28.6 | -35.0 | -27.7 | 14.6 | 13.9 | 11.9 |
| ferns | 11.43-13.60 | -13.8 | -29.3 | -35.4 | -28.4 | 14.6 | 14.5 | 11.7 |
| sniff | 13.60-15.60 | -14.3 | -29.9 | -36.4 | -29.0 | 14.7 | 14.8 | 7.6 |
| tug | 15.60-17.87 | -15.9 | -30.8 | -29.3 | -27.2 | 11.2 | 10.9 | 6.2 |
| kitchen | 17.87-23.27 | -13.6 | -32.6 | -35.3 | -30.7 | 17.1 | 16.6 | 13.5 |
| pullback | 23.27-27.50 | -13.9 | -29.5 | -34.7 | -28.4 | 14.5 | 14.3 | 10.7 |
| table | 27.50-36.37 | -14.3 | -29.8 | -36.4 | -29.0 | 14.7 | 15.5 | 11.5 |
| claw | 36.37-38.90 | -14.2 | -30.2 | -36.7 | -29.3 | 15.1 | 15.0 | 12.8 |
| scraps | 38.90-42.97 | -14.8 | -30.8 | -38.5 | -30.1 | 15.3 | 14.7 | 10.4 |
| cerato | 42.97-46.00 | -13.3 | -28.2 | -27.5 | -24.9 | 11.6 | 13.7 | 7.1 |
| own | 46.00-48.47 | -14.7 | -30.8 | -36.6 | -29.8 | 15.1 | 14.0 | 10.6 |
| dry | 48.47-53.03 | -14.4 | -30.4 | -37.8 | -29.7 | 15.3 | 15.4 | 12.0 |
| finale | 53.03-57.27 | -14.5 | -29.5 | -33.8 | -28.2 | 13.6 | 14.9 | 8.8 |

## Music map (original comic march score in D minor / Dorian, 4/4 at 90 bpm: beat = 20 frames, bar = 80 frames; pizzicato, glockenspiel, low clarinet / bassoon, soft timpani, slow tick)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.0, wide -10.0, walk -10.5, ferns -10.5, sniff -10.5, tug -10.0, kitchen -14.0, pullback -10.5, table -10.5, claw -11.0, scraps -11.0, cerato -10.0, own -11.0, dry -11.0, finale -10.0. Applied section gains (dB): hook -6.1, wide -4.9, walk -3.8, ferns -4.6, sniff -5.8, tug -12.1, kitchen -7.9, pullback -6.4, table -6.9, claw -6.4, scraps -5.7, cerato -11.0, own -6.0, dry -8.0, finale -9.8.

Rides (music only, dB):  (none).

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: low clarinet D, sparse D-minor pizzicato; cut dead at the glance (frame 104), silent until after the white flash (116) |
| 0.00 | 0 | slow woodblock tick (one per beat, 90 bpm), louder in the Ceratosaurus build |
| 3.87 | 116 | wide Jurassic establishing: airy F-C pizzicato, three vibes notes |
| 8.87 | 266 | sneaky stalk: staccato Dm-Gm-A7 pizzicato, bassoon tiptoe line; sad bassoon fall at the wince (frame 452) |
| 15.60 | 468 | tug: thin pizzicato + soft timpani on the beat |
| 17.20 | 516 | scrape stab: Dm pizzicato chord + timpani (kick 516) |
| 17.87 | 536 | kitchen night: very sparse Am-Dm pizzicato, soft pads, two music-box plinks at the fridge and the wing |
| 23.27 | 698 | match-cut stab, then the stalk motif under the chewing |
| 27.50 | 825 | table: curious plucky C-F-Am-Dm pizzicato, vibes tune; glock tick on the bite marks (840) |
| 36.37 | 1091 | claw hero: glock sparkle, sparse pizzicato, warm pad |
| 38.90 | 1167 | scavenging: sparse Dm-Gm pizzicato, low bassoon; the open question gets two held clarinet notes |
| 42.97 | 1289 | Ceratosaurus + shadow: Dm-Bb-A7 march, rising pizzicato, timpani from the midpoint |
| 44.50 | 1335 | SHADOW STINGER (frame 1335): low Dm pizzicato chord + timpani + bassoon + glock plink, pad swell |
| 47.33 | 1420 | own foot: deadpan bassoon shrug, near-empty pizzicato |
| 48.47 | 1454 | dry season + burial time-lapse: warm pad progression Dm-Bb-F-C, slow vibes, soft clarinet |
| 53.03 | 1591 | golden finale: light F-C-Dm-A7 march, clarinet tune |
| 56.37 | 1691 | BUTTON: D major pizzicato chord + timpani + glock + bassoon, faded by the last frame |

## Listen-proxy checks
- length: 2748800 samples = 57.2667 s (expected 2748800 = 1718/30 s): OK
- sample peak -1.22 dBFS, clipped samples (|x| >= 0.999): 0
- speech p10 voice-vs-bed margin: min 6.2 LU (> 0 required): OK; worst: tug 6.2, cerato 7.1, sniff 7.6
- music silent windows (0.25 s, < -60 dBFS) outside the intentional silences: none
- intentional music silence: frames 104-120 (the hook glance and white flash)

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.2 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | next word (frames after the picture) | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | bed_plain (bed, integrated) | Morrison dry season: hot dry wind, cicada-ish buzz, insect ticks (frames 0-536) | - | -28 | -28.0 | -42.2 | +0.00 |
| 2 | 0.000 | 0.0 | bed_river (bed, integrated) | low river trickle, far (frames 0-536) | - | -37 | -37.0 | -51.2 | +0.00 |
| 3 | 0.000 | 0.0 | bed_wind (bed, integrated) | dry hot wind, brighter (frames 0-536) | - | -34 | -34.0 | -48.2 | +0.00 |
| 4 | 0.133 | 4.0 | allo_chew | Allosaurus gnaws the dead foot | An (+-4) | -12 | -18.0 | -32.2 | +0.05 |
| 5 | 0.467 | 14.0 | allo_chew | Allosaurus gnaws the dead foot | got (+11) | -12 | -18.0 | -32.2 | +0.05 |
| 6 | 0.867 | 26.0 | allo_chew | Allosaurus gnaws the dead foot | got (+-1) | -12 | -18.0 | -32.2 | +0.05 |
| 7 | 1.333 | 40.0 | allo_chew | Allosaurus gnaws the dead foot | hungry, (+-4) | -12 | -18.0 | -32.2 | +0.05 |
| 8 | 1.800 | 54.0 | allo_chew | Allosaurus gnaws the dead foot | it (+-1) | -12 | -18.0 | -32.2 | +0.05 |
| 9 | 2.300 | 69.0 | allo_chew | Allosaurus gnaws the dead foot | on (+-4) | -12 | -18.0 | -32.2 | +0.05 |
| 10 | 2.667 | 80.0 | allo_chew | Allosaurus gnaws the dead foot | Allosaurus's (+2) | -12 | -18.0 | -32.2 | +0.05 |
| 11 | 3.033 | 91.0 | allo_chew | Allosaurus gnaws the dead foot | toes. (+13) | -12 | -18.0 | -32.2 | +0.05 |
| 12 | 3.433 | 103.0 | gulp | it freezes: last swallow, then a beat of silence | toes. (+1) | -18 | -24.0 | -38.2 | +0.00 |
| 13 | 3.600 | 108.0 | flash_whoosh | whoosh into the white flash | toes. (+-4) | -5 | -11.0 | -25.2 | +0.00 |
| 14 | 3.867 | 116.0 | flash_whump | low whump under the flash | This (+0) | -9 | -15.0 | -29.2 | +0.00 |
| 15 | 5.000 | 150.0 | far_call | distant low call over the dry floodplain | million (+7) | -25 | -31.0 | -45.9 | +0.50 |
| 16 | 8.933 | 268.0 | allo_step | Allosaurus walks on dry mud (dull thuds, dust crackle) | The (+-2) | -13 | -19.0 | -33.2 | +0.40 |
| 17 | 9.733 | 292.0 | allo_step | Allosaurus walks on dry mud (dull thuds, dust crackle) | and (+-4) | -13 | -19.0 | -33.2 | +0.20 |
| 18 | 10.533 | 316.0 | allo_step | Allosaurus walks on dry mud (dull thuds, dust crackle) | out (+-2) | -13 | -19.0 | -33.2 | -0.00 |
| 19 | 11.333 | 340.0 | allo_step | Allosaurus walks on dry mud (dull thuds, dust crackle) | The (+3) | -13 | -19.0 | -33.2 | -0.20 |
| 20 | 11.467 | 344.0 | fern_push | head pushes through dry ferns (rustle) | The (+-1) | -15 | -21.0 | -35.2 | +0.10 |
| 21 | 11.867 | 356.0 | fern_push2 | fronds snap back | lowered (+5) | -20 | -26.0 | -40.2 | -0.10 |
| 22 | 14.800 | 444.0 | sniff | Allosaurus sniffs the carcass | was (+-1) | -16 | -22.0 | -36.2 | -0.10 |
| 23 | 15.067 | 452.0 | sniff | Allosaurus sniffs the carcass | already (+-4) | -16 | -22.0 | -36.2 | +0.10 |
| 24 | 15.267 | 458.0 | sigh | disappointed low grunt | gone. (+-1) | -17 | -23.0 | -37.2 | +0.00 |
| 25 | 15.600 | 468.0 | bone_creak | bone tugs and creaks (468-510) | It (+0) | -16 | -22.0 | -36.2 | +0.00 |
| 26 | 16.267 | 488.0 | tug_grunt | effort grunt | foot (+3) | -18 | -24.0 | -38.2 | +0.00 |
| 27 | 16.733 | 502.0 | scrape | teeth scrape along the bone | until (+-3) | -11 | -17.0 | -31.2 | +0.00 |
| 28 | 17.200 | 516.0 | bone_crunch | scrape + crunch (kick 516) | scraped (+0) | -4 | -10.0 | -24.2 | +0.00 |
| 29 | 17.300 | 519.0 | bone_thud | jerk back: low thud | scraped (+-3) | -11 | -17.0 | -31.2 | +0.00 |
| 30 | 17.467 | 524.0 | chips | bone chips patter | bone. (+6) | -22 | -28.0 | -42.2 | +0.00 |
| 31 | 17.600 | 528.0 | bed_kitchen (bed, integrated) | night kitchen room tone hum (frames 536-698) | - | -31 | -31.0 | -45.2 | +0.00 |
| 32 | 18.500 | 555.0 | seal | fridge door seal unsticks | morning, (+-4) | -13 | -19.0 | -33.2 | +0.10 |
| 33 | 18.633 | 559.0 | door_creak | door swings open: long creak | you (+6) | -15 | -21.0 | -35.2 | +0.15 |
| 34 | 19.000 | 570.0 | bed_fridge (bed, integrated) | fridge compressor hum once the door is open (565-698) | - | -31 | -31.0 | -45.2 | +0.00 |
| 35 | 19.433 | 583.0 | light_buzz | fridge light flicks on: tiny thunk | fridge (+-2) | -22 | -28.0 | -42.2 | +0.00 |
| 36 | 19.867 | 596.0 | shelf_slide | a shelf rattle as the camera pushes in | find (+-3) | -26 | -32.0 | -46.2 | +0.00 |
| 37 | 21.000 | 630.0 | bottle_clink | mustard bottle clinks against the glass shelf | wing (+-1) | -12 | -18.0 | -32.2 | +0.20 |
| 38 | 21.200 | 636.0 | clink_ring | small second tick | the (+2) | -22 | -28.0 | -42.2 | +0.20 |
| 39 | 21.800 | 654.0 | human_gnaw | human gnaws the chicken wing | You (+2) | -15 | -21.0 | -35.2 | -0.05 |
| 40 | 22.167 | 665.0 | human_gnaw | human gnaws the chicken wing | gnaw (+-2) | -15 | -21.0 | -35.2 | -0.05 |
| 41 | 22.633 | 679.0 | human_gnaw | human gnaws the chicken wing | the (+-3) | -15 | -21.0 | -35.2 | -0.05 |
| 42 | 23.000 | 690.0 | bed_plain (bed, integrated) | Morrison dry season: hot dry wind, cicada-ish buzz, insect ticks (frames 698-825) | - | -28 | -28.0 | -42.2 | +0.00 |
| 43 | 23.000 | 690.0 | bed_river (bed, integrated) | low river trickle, far (frames 698-825) | - | -37 | -37.0 | -51.2 | +0.00 |
| 44 | 23.000 | 690.0 | bed_wind (bed, integrated) | dry hot wind, brighter (frames 698-825) | - | -34 | -34.0 | -48.2 | +0.00 |
| 45 | 23.000 | 690.0 | human_gnaw | human gnaws the chicken wing | There's (+8) | -15 | -21.0 | -35.2 | -0.05 |
| 46 | 23.200 | 696.0 | match_whoosh | match cut: wing bone to toe | There's (+2) | -14 | -20.0 | -34.2 | +0.00 |
| 47 | 23.333 | 700.0 | allo_chew | Allosaurus gnaws the toe | There's (+-2) | -12 | -18.0 | -32.2 | +0.05 |
| 48 | 23.800 | 714.0 | allo_chew | Allosaurus gnaws the toe | meat (+3) | -12 | -18.0 | -32.2 | +0.05 |
| 49 | 24.400 | 732.0 | allo_chew | Allosaurus gnaws the toe | toe, (+-4) | -12 | -18.0 | -32.2 | +0.05 |
| 50 | 24.733 | 742.0 | allo_chew | Allosaurus gnaws the toe | tooth (+0) | -12 | -18.0 | -32.2 | +0.05 |
| 51 | 24.833 | 745.0 | pullback_whoosh | slow pull back | tooth (+-3) | -24 | -30.0 | -44.2 | +0.00 |
| 52 | 25.000 | 750.0 | allo_chew_far | chewing carries on, farther away | marks (+1) | -17 | -23.0 | -40.0 | +0.05 |
| 53 | 25.533 | 766.0 | allo_chew_far | chewing carries on, farther away | suggest (+2) | -18 | -24.5 | -41.5 | +0.05 |
| 54 | 25.967 | 779.0 | allo_chew_far | chewing carries on, farther away | the (+1) | -20 | -26.0 | -43.0 | +0.05 |
| 55 | 26.433 | 793.0 | allo_chew_far | chewing carries on, farther away | cuts (+1) | -22 | -27.5 | -44.5 | +0.05 |
| 56 | 27.033 | 811.0 | allo_chew_far | chewing carries on, farther away | gone. (+3) | -23 | -29.0 | -46.0 | +0.05 |
| 57 | 27.233 | 817.0 | bed_table (bed, integrated) | quiet lab room (frames 825-1167) | - | -32 | -32.0 | -46.2 | +0.00 |
| 58 | 27.500 | 825.0 | slide1 | camera slides along row 1 | About (+0) | -26 | -32.0 | -46.2 | +0.00 |
| 59 | 27.833 | 835.0 | mark | tooth mark 1 scratched into a bone | three (+0) | -13 | -19.0 | -33.2 | -0.30 |
| 60 | 28.000 | 840.0 | mark | tooth mark 2 scratched into a bone | in (+-2) | -5 | -11.0 | -25.2 | +0.00 |
| 61 | 28.167 | 845.0 | mark | tooth mark 3 scratched into a bone | ten (+-4) | -13 | -19.0 | -33.2 | +0.30 |
| 62 | 33.133 | 994.0 | slide2 | camera slides to the clean row | Other (+6) | -26 | -32.0 | -46.2 | +0.00 |
| 63 | 36.233 | 1087.0 | slide3 | swoop into the claw close-up | One (+4) | -20 | -26.0 | -40.2 | +0.00 |
| 64 | 36.367 | 1091.0 | glint | claw glint chime | One (+0) | -11 | -17.0 | -31.2 | +0.00 |
| 65 | 38.633 | 1159.0 | bed_plain (bed, integrated) | Morrison dry season: hot dry wind, cicada-ish buzz, insect ticks (frames 1167-1718) | - | -28 | -28.0 | -42.2 | +0.00 |
| 66 | 38.633 | 1159.0 | bed_river (bed, integrated) | low river trickle, far (frames 1167-1718) | - | -37 | -37.0 | -51.2 | +0.00 |
| 67 | 38.633 | 1159.0 | bed_wind (bed, integrated) | dry hot wind, brighter (frames 1167-1718) | - | -34 | -34.0 | -48.2 | +0.00 |
| 68 | 38.867 | 1166.0 | plain_whoosh | back to the plain | Bites (+1) | -26 | -32.0 | -46.2 | +0.00 |
| 69 | 39.167 | 1175.0 | pick | Allosaurus picks at scraps (small tears) | on (+1) | -17 | -23.0 | -37.2 | +0.05 |
| 70 | 39.867 | 1196.0 | pick | Allosaurus picks at scraps (small tears) | that (+-3) | -17 | -23.0 | -37.2 | +0.05 |
| 71 | 40.467 | 1214.0 | pick | Allosaurus picks at scraps (small tears) | scavenging. (+-4) | -17 | -23.0 | -37.2 | +0.05 |
| 72 | 42.067 | 1262.0 | look_grunt | deadpan low hum while it looks around | an (+1) | -22 | -28.0 | -42.2 | +0.00 |
| 73 | 43.167 | 1295.0 | cerato_step | Ceratosaurus steps in (lighter, quicker) | or (+16) | -14 | -20.0 | -34.2 | -0.50 |
| 74 | 43.800 | 1314.0 | cerato_step | Ceratosaurus steps in (lighter, quicker) | or (+-3) | -14 | -20.0 | -34.2 | -0.40 |
| 75 | 44.433 | 1333.0 | shadow_boom | very low impact under the shadow | eater (+1) | -6 | -12.0 | -26.2 | +0.00 |
| 76 | 44.500 | 1335.0 | shadow_whoosh | huge shadow sweeps over (1335, kick) | eater (+-1) | -3 | -9.0 | -23.2 | +0.00 |
| 77 | 44.633 | 1339.0 | shadow_rumble | low rumble of something much bigger | could (+1) | -12 | -18.0 | -33.3 | +0.00 |
| 78 | 45.100 | 1353.0 | gasp_a | Allosaurus gasps | left (+-1) | -17 | -23.0 | -37.2 | +0.20 |
| 79 | 45.200 | 1356.0 | gasp_c | Ceratosaurus squeaks | left (+-4) | -18 | -24.0 | -38.2 | -0.40 |
| 80 | 47.367 | 1421.0 | own_gulp | awkward gulp at its own foot | that's (+0) | -18 | -24.0 | -38.2 | +0.00 |
| 81 | 47.600 | 1428.0 | own_tick | deadpan tick | cannibalism. (+2) | -22 | -28.0 | -42.2 | +0.00 |
| 82 | 48.333 | 1450.0 | dry_gust | hot gust over the cracked mud | Food (+4) | -23 | -29.0 | -43.2 | +0.00 |
| 83 | 50.200 | 1506.0 | bed_sand (bed, integrated) | sand hiss, swelling over the time-lapse (1510-1591) | - | -29 | -29.0 | -43.2 | +0.00 |
| 84 | 50.467 | 1514.0 | puff | sand drifts over the bones (puff) | Slow (+-4) | -23 | -29.0 | -43.2 | -0.40 |
| 85 | 50.667 | 1520.0 | far_step | dinosaurs pass in silhouette (far steps) | could (+3) | -22 | -28.0 | -42.3 | +0.60 |
| 86 | 50.833 | 1525.0 | puff | sand drifts over the bones (puff) | could (+-2) | -23 | -29.0 | -43.2 | -0.25 |
| 87 | 51.200 | 1536.0 | puff | sand drifts over the bones (puff) | help (+2) | -23 | -29.0 | -43.2 | -0.10 |
| 88 | 51.533 | 1546.0 | far_step | dinosaurs pass in silhouette (far steps) | explain (+0) | -22 | -28.0 | -42.3 | +0.00 |
| 89 | 51.567 | 1547.0 | puff | sand drifts over the bones (puff) | explain (+-1) | -23 | -29.0 | -43.2 | +0.05 |
| 90 | 51.933 | 1558.0 | puff | sand drifts over the bones (puff) | all (+-3) | -23 | -29.0 | -43.2 | +0.20 |
| 91 | 52.300 | 1569.0 | puff | sand drifts over the bones (puff) | marks. (+2) | -23 | -29.0 | -43.2 | +0.35 |
| 92 | 52.400 | 1572.0 | far_step | dinosaurs pass in silhouette (far steps) | marks. (+-1) | -22 | -28.0 | -42.3 | -0.60 |
| 93 | 52.667 | 1580.0 | puff | sand drifts over the bones (puff) | A (+11) | -23 | -29.0 | -43.2 | -0.40 |
| 94 | 53.233 | 1597.0 | allo_step | Allosaurus returns across the mud | lying (+2) | -15 | -21.0 | -35.2 | +0.50 |
| 95 | 53.333 | 1600.0 | cerato_pick | Ceratosaurus picks at the carcass | lying (+-1) | -17 | -23.0 | -37.2 | -0.40 |
| 96 | 53.800 | 1614.0 | cerato_pick | Ceratosaurus picks at the carcass | the (+-3) | -17 | -23.0 | -37.2 | -0.40 |
| 97 | 53.967 | 1619.0 | allo_step | Allosaurus returns across the mud | floodplain (+-4) | -15 | -21.0 | -35.2 | +0.37 |
| 98 | 54.267 | 1628.0 | cerato_pick | Ceratosaurus picks at the carcass | gives (+-1) | -17 | -23.0 | -37.2 | -0.40 |
| 99 | 54.700 | 1641.0 | allo_step | Allosaurus returns across the mud | dinosaurs (+3) | -15 | -21.0 | -35.2 | +0.23 |
| 100 | 54.833 | 1645.0 | cerato_leave | Ceratosaurus leaves (fading steps) | dinosaurs (+-1) | -17 | -23.0 | -37.2 | -0.30 |
| 101 | 55.433 | 1663.0 | allo_step | Allosaurus returns across the mud | time (+-3) | -15 | -21.0 | -35.2 | +0.10 |
| 102 | 55.500 | 1665.0 | cerato_leave | Ceratosaurus leaves (fading steps) | to (+2) | -17 | -23.0 | -37.2 | -0.50 |
| 103 | 55.867 | 1676.0 | allo_chew_end | Allosaurus chews the toe again (callback to the hook) | picking (+3) | -13 | -19.0 | -33.2 | +0.05 |
| 104 | 56.167 | 1685.0 | cerato_leave | Ceratosaurus leaves (fading steps) | at (+0) | -17 | -23.0 | -37.2 | -0.70 |
| 105 | 56.400 | 1692.0 | allo_chew_end | Allosaurus chews the toe again (callback to the hook) | it. (+-2) | -14 | -20.5 | -34.7 | +0.05 |
| 106 | 56.767 | 1703.0 | allo_chew_end | Allosaurus chews the toe again (callback to the hook) | - (+0) | -16 | -22.0 | -36.2 | +0.05 |
