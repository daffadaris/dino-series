# The Dinosaurs That Came With Fool's Gold - soundtrack cue sheet (step 8, Sound)

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `public/bernissart/voiceover.wav`, gain only (no EQ, no compression, no pitch). Picture timing read from `src/video/bernissart/story.ts` by `timeline.py`.

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 2,889,600 samples = 1806 frames / 30 = 60.200 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.0 LU, max momentary -8.1 LUFS, max short-term -12.4 LUFS
- Stems: voice -14.2 LUFS, music -29.3 LUFS, sfx -31.1 LUFS (voice gain -0.62 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 0.91 dB, active (>0.1 dB) on 1.32 % of samples, >0.5 dB on 0.15 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         2.0 LU
    Threshold: -34.1 LUFS
    LRA low:   -15.1 LUFS
    LRA high:  -13.1 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.57 | -13.1 | -27.1 | -31.8 | -26.1 | 13.0 | 11.2 | 5.1 |
| museum | 3.57-5.83 | -14.6 | -29.6 | -31.5 | -27.9 | 13.3 | 13.7 | 7.7 |
| descent | 5.83-11.63 | -14.8 | -30.3 | -34.9 | -29.0 | 14.2 | 14.7 | 8.7 |
| pyrite | 11.63-13.40 | -14.7 | -30.2 | -33.2 | -28.4 | 13.7 | 15.0 | 9.2 |
| telegraph | 13.40-18.23 | -13.3 | -29.4 | -33.1 | -27.9 | 14.6 | 14.4 | 9.3 |
| work | 18.23-26.33 | -14.3 | -29.8 | -28.5 | -27.0 | 12.7 | 13.4 | 5.9 |
| visitors | 26.33-29.53 | -13.8 | -29.3 | -36.7 | -28.6 | 14.8 | 14.4 | 11.3 |
| crumble | 29.53-31.80 | -15.0 | -29.4 | -25.7 | -26.0 | 11.0 | 12.8 | 2.9 |
| luckily | 31.80-34.40 | -14.2 | -29.8 | -43.7 | -29.6 | 15.5 | 16.7 | 13.8 |
| inside | 34.40-39.80 | -14.2 | -29.2 | -30.1 | -27.0 | 12.8 | 15.3 | 7.1 |
| damp | 39.80-44.17 | -14.5 | -29.5 | -30.4 | -28.4 | 13.9 | 16.7 | 5.5 |
| swings | 44.17-47.07 | -13.5 | -29.6 | -37.5 | -28.8 | 15.3 | 14.7 | 11.0 |
| fix | 47.07-52.63 | -15.2 | -31.2 | -34.1 | -29.5 | 14.2 | 14.5 | 10.3 |
| crates | 52.63-54.67 | -12.6 | -28.7 | -31.7 | -27.1 | 14.5 | 14.4 | 12.9 |
| cellar | 54.67-58.33 | -14.8 | -30.3 | -28.6 | -26.6 | 11.8 | 15.1 | 6.0 |
| wry | 58.33-60.20 | -13.9 | -28.9 | -35.1 | -27.9 | 14.0 | 13.3 | 10.7 |

## Music map (original museum-mystery score in D minor / Dorian, 4/4 at 90 bpm: beat = 20 frames, bar = 80 frames; pizzicato, glockenspiel, low clarinet / bassoon, soft timpani, slow tick)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.0, museum -10.0, descent -10.5, pyrite -10.5, telegraph -11.0, work -10.5, visitors -10.5, crumble -9.5, luckily -10.5, inside -10.0, damp -10.0, swings -11.0, fix -11.0, crates -11.0, cellar -10.5, wry -10.0. Applied section gains (dB): hook -4.1, museum -9.2, descent -8.8, pyrite -9.2, telegraph -5.2, work -5.8, visitors -7.7, crumble -12.4, luckily -7.1, inside -7.8, damp -9.1, swings -6.8, fix -8.1, crates -4.6, cellar -10.5, wry -6.8.

Rides (music only, dB):  (none).

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: low clarinet D, sparse pizzicato in D minor, pad |
| 0.00 | 0 | slow woodblock tick (one per beat, 90 bpm) through the whole short; doubled in the tense stretch 29.5-44.1 s |
| 3.23 | 97 | glitter (frame 97): glockenspiel cascade D-F-A-D up an octave |
| 3.57 | 107 | button chord (D minor add) + glock on the white flash (frame 107), then the band is gone |
| 3.67 | 110 | museum: light pizzicato F - Gm, little glock tune, low clarinet |
| 7.27 | 218 | shaft descent (frames 218-262): falling pizzicato run A5 down to A3 |
| 8.73 | 262 | bones in the clay: pad, low clarinet line D-F-E-D over a bassoon pedal |
| 11.63 | 349 | pyrite: glock sparkle, then a falling bassoon 'wah' + low pizzicato Gm on 'fool's' (frame 382) |
| 13.40 | 402 | telegraph: sparse tiptoe pizzicato Dm - A7, low clarinet; the key taps are the SFX |
| 17.33 | 520 | crumbs (frame 520): falling pizzicato drip A5 down to A4, soft timpani D, bassoon pedal |
| 18.23 | 547 | work: light pizzicato F - C (plaster), plodding Dm with a clarinet tune (wagons), careful sparse Dm - Gm - A7 (workshop), busier Gm - A7 (glue) |
| 26.33 | 790 | visitors: gentle pizzicato F - C - Dm - Bb with a glock + vibes tune; a low clarinet D warns before the crack |
| 29.53 | 886 | crack (frame 886): tritone pizzicato cluster D - Ab + timpani + bassoon; nervous D / Eb bass, tritone ostinato |
| 31.33 | 940 | CHUNK FALLS (frame 940): cluster D-Ab-D + big timpani + bassoon + glock crash |
| 31.80 | 954 | luckily: lighter F - C - Bb - F pizzicato, clarinet tune, glock |
| 35.53 | 1066 | inside (frame 1066): glock crystals falling D7 to F6 + timpani D, pad; tense |
| 36.43 | 1093 | freezer: cold sparse pizzicato, high pad, music-box shimmer as the water freezes |
| 39.40 | 1182 | BOTTLE SPLITS (frame 1182): tritone cluster + timpani + glock + bassoon |
| 39.80 | 1194 | damp: pointillist pizzicato drips over a bassoon drone |
| 41.93 | 1258 | crystals: a quickening, rising pizzicato ostinato over a swelling pad |
| 43.70 | 1311 | BONE PUSHED APART (frame 1311): cluster + timpani + glock + bassoon; the ostinato stops dead |
| 44.17 | 1325 | swings: uneasy sparse pizzicato Dm - Gm, a wobbling clarinet D - C# |
| 47.07 | 1412 | fix: calm, purposeful pizzicato Bb - F - Gm - C, clarinet tune; glock ding as the glass settles (frame 1548) |
| 52.63 | 1579 | crates: slow plodding pizzicato + bassoon, Dm - A7 |
| 54.67 | 1640 | cellar: low pad, bassoon D, sparse pizzicato; tick thins out |
| 56.23 | 1687 | BOMB (frame 1687): low timpani + cluster D1 - D2 - Ab; pad holds |
| 57.27 | 1718 | drip (frame 1718): a single glock plink E6 and one low pizzicato D answers |
| 58.33 | 1750 | wry ending: gentle pizzicato Dm - Gm - A7, clarinet tune that lands on F# |
| 60.00 | 1800 | BUTTON: D major pizzicato chord (the F# turns it major) + timpani + glock + bassoon on frame 1800, faded by the last frame |

## Listen-proxy checks
- length: 2889600 samples = 60.2000 s (expected 2889600 = 1806/30 s): OK
- sample peak -1.21 dBFS, clipped samples (|x| >= 0.999): 0
- speech p10 voice-vs-bed margin: min 2.9 LU (> 0 required): OK; worst: crumble 2.9, hook 5.1, damp 5.5
- music silent windows (0.25 s, < -60 dBFS) outside the intentional silences: none
- intentional music silences: none (a slow woodblock tick and pads run through the whole short)

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -14.2 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | next word (frames after the picture) | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | bed_mine (bed, integrated) | mine: low cavern rumble, distant drips, faint timber creak, lamp hiss (frames 0-110) | - | -28 | -28.0 | -42.2 | +0.00 |
| 2 | 0.433 | 13.0 | pick | miner 2 swings the pick into the clay (frame 13) | goes (+1) | -12 | -18.0 | -32.2 | +0.40 |
| 3 | 0.700 | 21.0 | pick | miner 1 swings the pick into the clay (frame 21) | that (+-1) | -12 | -18.0 | -32.2 | -0.30 |
| 4 | 1.133 | 34.0 | pick | miner 2 swings the pick into the clay (frame 34) | in (+3) | -12 | -18.0 | -32.2 | +0.40 |
| 5 | 1.400 | 42.0 | pick | miner 1 swings the pick into the clay (frame 42) | Belgium (+-2) | -12 | -18.0 | -32.2 | -0.30 |
| 6 | 1.833 | 55.0 | pick | miner 2 swings the pick into the clay (frame 55) | found (+-1) | -12 | -18.0 | -32.2 | +0.40 |
| 7 | 3.167 | 95.0 | gasp | miners gasp at the glitter | of (+3) | -15 | -21.0 | -35.2 | +0.00 |
| 8 | 3.233 | 97.0 | glitter | the log flashes gold: glittering chime | of (+1) | -8 | -14.0 | -28.2 | +0.00 |
| 9 | 3.333 | 100.0 | twinkle | gold twinkles on | of (+-2) | -17 | -23.0 | -37.2 | +0.02 |
| 10 | 3.467 | 104.0 | bed_hall (bed, integrated) | hall: large-room air, echoing footsteps (frames 110-175) | - | -31 | -31.0 | -45.2 | +0.00 |
| 11 | 3.500 | 105.0 | twinkle | gold twinkles on | The (+7) | -17 | -23.0 | -37.2 | -0.21 |
| 12 | 3.567 | 107.0 | flash_whoosh | reverse swell into the white flash + soft low whoomp | The (+5) | -5 | -11.0 | -25.2 | +0.00 |
| 13 | 3.667 | 110.0 | twinkle | gold twinkles on | The (+2) | -17 | -23.0 | -37.2 | +0.32 |
| 14 | 3.733 | 112.0 | murmur | visitors murmur in the museum glimpse | The (+0) | -21 | -27.0 | -41.4 | +0.00 |
| 15 | 5.633 | 169.0 | bed_yard (bed, integrated) | yard: March wind, distant pit machinery + winding wheel, crows, horses (frames 175-218) | - | -28 | -28.0 | -42.2 | +0.00 |
| 16 | 5.833 | 175.0 | whoosh_xfade | crossfade into shot 4 (pithead) | By (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 17 | 5.933 | 178.0 | run_step | the miner runs across the pithead (4.2 m/s) | By (+-3) | -17 | -23.0 | -37.2 | +0.52 |
| 18 | 6.133 | 184.0 | run_step | the miner runs across the pithead (4.2 m/s) | March (+1) | -17 | -23.0 | -37.2 | +0.35 |
| 19 | 6.300 | 189.0 | run_step | the miner runs across the pithead (4.2 m/s) | March (+-4) | -17 | -23.0 | -37.2 | +0.21 |
| 20 | 6.500 | 195.0 | run_step | the miner runs across the pithead (4.2 m/s) | 1878, (+-1) | -17 | -23.0 | -37.2 | +0.04 |
| 21 | 6.700 | 201.0 | run_step | the miner runs across the pithead (4.2 m/s) | miners (+17) | -17 | -23.0 | -37.2 | -0.13 |
| 22 | 6.867 | 206.0 | run_step | the miner runs across the pithead (4.2 m/s) | miners (+12) | -17 | -23.0 | -37.2 | -0.27 |
| 23 | 7.067 | 212.0 | bed_mine (bed, integrated) | mine: low cavern rumble, distant drips, faint timber creak, lamp hiss (frames 218-402) | - | -28 | -28.0 | -42.2 | +0.00 |
| 24 | 7.067 | 212.0 | run_step | the miner runs across the pithead (4.2 m/s) | miners (+6) | -17 | -23.0 | -37.2 | -0.43 |
| 25 | 7.267 | 218.0 | cable_rattle | cage cable clanks as it runs | miners (+0) | -14 | -20.0 | -34.2 | -0.30 |
| 26 | 8.000 | 240.0 | shaft_whoosh | camera drops down the shaft (frames 218-262): wind rushing past | had (+7) | -11 | -17.0 | -31.2 | +0.00 |
| 27 | 8.733 | 262.0 | landing | the camera reaches the chamber: soft landing thud | bones (+-1) | -13 | -19.0 | -33.2 | +0.00 |
| 28 | 8.867 | 266.0 | timber_creak | shaft timbers settle | in (+4) | -20 | -26.0 | -40.2 | -0.50 |
| 29 | 11.833 | 355.0 | twinkle | the pyrite still glitters | glitter (+-1) | -18 | -24.0 | -38.2 | +0.00 |
| 30 | 12.733 | 382.0 | pyrite_blip | 'fool's gold': the shine deflates | or (+-4) | -9 | -15.0 | -29.2 | +0.00 |
| 31 | 13.200 | 396.0 | bed_yard (bed, integrated) | yard: March wind, distant pit machinery + winding wheel, crows, horses (frames 402-490) | - | -28 | -28.0 | -42.2 | +0.00 |
| 32 | 13.400 | 402.0 | tap | telegraph key tap | On (+0) | -17 | -23.0 | -37.2 | +0.05 |
| 33 | 13.400 | 402.0 | whoosh_xfade | crossfade into shot 7 (telegraph) | On (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 34 | 13.700 | 411.0 | tap | telegraph key tap | 12th (+-1) | -17 | -23.0 | -37.2 | +0.05 |
| 35 | 14.000 | 420.0 | tap | telegraph key tap | of (+2) | -17 | -23.0 | -37.2 | +0.05 |
| 36 | 14.300 | 429.0 | tap | telegraph key tap | Gustave (+6) | -17 | -23.0 | -37.2 | +0.05 |
| 37 | 14.600 | 438.0 | tap | telegraph key tap | Gustave (+-3) | -17 | -23.0 | -37.2 | +0.05 |
| 38 | 14.900 | 447.0 | tap | telegraph key tap | Arnaut (+-4) | -17 | -23.0 | -37.2 | +0.05 |
| 39 | 15.200 | 456.0 | tap | telegraph key tap | the (+2) | -17 | -23.0 | -37.2 | +0.05 |
| 40 | 15.500 | 465.0 | tap | telegraph key tap | museum (+-2) | -13 | -19.0 | -33.2 | +0.05 |
| 41 | 15.800 | 474.0 | tap | telegraph key tap (the big one) | by (+-1) | -9 | -15.0 | -29.2 | +0.05 |
| 42 | 16.100 | 483.0 | tap | telegraph key tap | that (+5) | -13 | -19.0 | -33.2 | +0.05 |
| 43 | 16.133 | 484.0 | bed_hall (bed, integrated) | hall: large-room air, echoing footsteps (frames 490-547) | - | -31 | -31.0 | -45.2 | +0.00 |
| 44 | 16.333 | 490.0 | whoosh_xfade | crossfade into shot 8 (telegramRead) | that (+-2) | -15 | -21.0 | -35.2 | +0.00 |
| 45 | 17.333 | 520.0 | crumb | a crumb falls (frame 520) | deteriorating. (+3) | -22 | -28.0 | -42.2 | +0.10 |
| 46 | 17.333 | 520.0 | dust | dust puff as the bone crumbles on the bench | deteriorating. (+3) | -18 | -24.0 | -38.2 | +0.20 |
| 47 | 17.367 | 521.0 | crumbs | crumbs trickle off the bench | deteriorating. (+2) | -19 | -25.0 | -39.2 | +0.20 |
| 48 | 17.400 | 522.0 | crumb | a crumb falls (frame 522) | deteriorating. (+1) | -22 | -28.0 | -42.2 | +0.15 |
| 49 | 17.467 | 524.0 | crumb | a crumb falls (frame 524) | deteriorating. (+-1) | -22 | -28.0 | -42.2 | +0.20 |
| 50 | 17.533 | 526.0 | crumb | a crumb falls (frame 526) | deteriorating. (+-3) | -22 | -28.0 | -42.2 | +0.25 |
| 51 | 17.600 | 528.0 | crumb | a crumb falls (frame 528) | The (+19) | -22 | -28.0 | -42.2 | +0.30 |
| 52 | 17.667 | 530.0 | crumb | a crumb falls (frame 530) | The (+17) | -22 | -28.0 | -42.2 | +0.35 |
| 53 | 17.733 | 532.0 | crumb | a crumb falls (frame 532) | The (+15) | -22 | -28.0 | -42.2 | +0.40 |
| 54 | 18.033 | 541.0 | bed_mine (bed, integrated) | mine: low cavern rumble, distant drips, faint timber creak, lamp hiss (frames 547-605) | - | -28 | -28.0 | -42.2 | +0.00 |
| 55 | 18.233 | 547.0 | whoosh_xfade | crossfade into shot 9 (plaster) | The (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 56 | 19.967 | 599.0 | bed_yard (bed, integrated) | yard: March wind, distant pit machinery + winding wheel, crows, horses (frames 605-667) | - | -28 | -28.0 | -42.2 | +0.00 |
| 57 | 20.133 | 604.0 | hoof | horse of wagon 3 steps | and (+-3) | -17 | -23.2 | -37.4 | -0.90 |
| 58 | 20.167 | 605.0 | hoof | horse of wagon 1 steps | and (+-4) | -14 | -20.0 | -34.2 | +0.19 |
| 59 | 20.167 | 605.0 | wagon (bed, integrated) | wagon 1 rolls: wheels, creaking boards | - | -29 | -29.0 | -43.2 | +0.31 |
| 60 | 20.167 | 605.0 | wagon (bed, integrated) | wagon 2 rolls: wheels, creaking boards | - | -33 | -33.0 | -47.2 | -0.33 |
| 61 | 20.167 | 605.0 | wagon (bed, integrated) | wagon 3 rolls: wheels, creaking boards | - | -33 | -33.0 | -47.2 | -0.90 |
| 62 | 20.167 | 605.0 | whoosh_xfade | crossfade into shot 10 (wagons) | and (+-4) | -15 | -21.0 | -35.2 | +0.00 |
| 63 | 20.233 | 607.0 | hoof | horse of wagon 2 steps | hauled (+-3) | -14 | -20.0 | -34.2 | -0.43 |
| 64 | 20.333 | 610.0 | hoof | horse of wagon 1 steps | up (+4) | -14 | -20.0 | -34.2 | +0.25 |
| 65 | 20.333 | 610.0 | hoof | horse of wagon 3 steps | up (+4) | -17 | -22.9 | -37.0 | -0.90 |
| 66 | 20.400 | 612.0 | hoof | horse of wagon 2 steps | up (+2) | -14 | -20.0 | -34.2 | -0.37 |
| 67 | 20.500 | 615.0 | hoof | horse of wagon 1 steps | up (+-1) | -14 | -20.0 | -34.2 | +0.30 |
| 68 | 20.500 | 615.0 | hoof | horse of wagon 3 steps | up (+-1) | -16 | -22.5 | -36.7 | -0.90 |
| 69 | 20.567 | 617.0 | hoof | horse of wagon 2 steps | up (+-3) | -14 | -20.0 | -34.2 | -0.32 |
| 70 | 20.667 | 620.0 | hoof | horse of wagon 1 steps | nearly (+-4) | -14 | -20.0 | -34.2 | +0.35 |
| 71 | 20.667 | 620.0 | hoof | horse of wagon 3 steps | nearly (+-4) | -16 | -22.1 | -36.3 | -0.90 |
| 72 | 20.767 | 623.0 | hoof | horse of wagon 2 steps | 600 (+3) | -14 | -20.0 | -34.2 | -0.27 |
| 73 | 20.833 | 625.0 | hoof | horse of wagon 1 steps | 600 (+1) | -14 | -20.0 | -34.2 | +0.41 |
| 74 | 20.833 | 625.0 | hoof | horse of wagon 3 steps | 600 (+1) | -16 | -21.7 | -35.9 | -0.89 |
| 75 | 20.833 | 625.0 | snort | a horse snorts | 600 (+1) | -22 | -28.0 | -42.2 | +0.20 |
| 76 | 20.933 | 628.0 | hoof | horse of wagon 2 steps | 600 (+-2) | -14 | -20.0 | -34.2 | -0.22 |
| 77 | 21.000 | 630.0 | hoof | horse of wagon 1 steps | 600 (+-4) | -14 | -20.0 | -34.2 | +0.46 |
| 78 | 21.000 | 630.0 | hoof | horse of wagon 3 steps | 600 (+-4) | -15 | -21.3 | -35.5 | -0.84 |
| 79 | 21.100 | 633.0 | hoof | horse of wagon 2 steps | blocks (+6) | -14 | -20.0 | -34.2 | -0.16 |
| 80 | 21.167 | 635.0 | hoof | horse of wagon 3 steps | blocks (+4) | -15 | -20.9 | -35.1 | -0.78 |
| 81 | 21.200 | 636.0 | hoof | horse of wagon 1 steps | blocks (+3) | -14 | -20.0 | -34.2 | +0.51 |
| 82 | 21.267 | 638.0 | hoof | horse of wagon 2 steps | blocks (+1) | -14 | -20.0 | -34.2 | -0.11 |
| 83 | 21.333 | 640.0 | hoof | horse of wagon 3 steps | blocks (+-1) | -14 | -20.5 | -34.7 | -0.73 |
| 84 | 21.367 | 641.0 | hoof | horse of wagon 1 steps | blocks (+-2) | -14 | -20.0 | -34.2 | +0.56 |
| 85 | 21.433 | 643.0 | hoof | horse of wagon 2 steps | blocks (+-4) | -14 | -20.0 | -34.2 | -0.06 |
| 86 | 21.500 | 645.0 | hoof | horse of wagon 3 steps | in (+3) | -14 | -20.1 | -34.3 | -0.68 |
| 87 | 21.533 | 646.0 | hoof | horse of wagon 1 steps | in (+2) | -14 | -20.0 | -34.2 | +0.62 |
| 88 | 21.600 | 648.0 | hoof | horse of wagon 2 steps | in (+0) | -14 | -20.0 | -34.2 | -0.00 |
| 89 | 21.667 | 650.0 | hoof | horse of wagon 3 steps | in (+-2) | -14 | -20.0 | -34.2 | -0.62 |
| 90 | 21.700 | 651.0 | hoof | horse of wagon 1 steps | in (+-3) | -14 | -20.0 | -34.2 | +0.67 |
| 91 | 21.767 | 653.0 | hoof | horse of wagon 2 steps | plaster. (+-1) | -14 | -20.0 | -34.2 | +0.05 |
| 92 | 21.833 | 655.0 | hoof | horse of wagon 3 steps | plaster. (+-3) | -14 | -20.0 | -34.2 | -0.57 |
| 93 | 21.867 | 656.0 | hoof | horse of wagon 1 steps | plaster. (+-4) | -14 | -20.4 | -34.6 | +0.72 |
| 94 | 21.933 | 658.0 | hoof | horse of wagon 2 steps | Before (+9) | -14 | -20.0 | -34.2 | +0.10 |
| 95 | 22.033 | 661.0 | bed_hall (bed, integrated) | hall: large-room air, echoing footsteps (frames 667-1640) | - | -31 | -31.0 | -45.2 | +0.00 |
| 96 | 22.033 | 661.0 | hoof | horse of wagon 1 steps | Before (+6) | -15 | -20.8 | -35.0 | +0.77 |
| 97 | 22.100 | 663.0 | hoof | horse of wagon 2 steps | Before (+4) | -14 | -20.0 | -34.2 | +0.15 |
| 98 | 22.200 | 666.0 | hoof | horse of wagon 1 steps | Before (+1) | -15 | -21.2 | -35.4 | +0.83 |
| 99 | 22.233 | 667.0 | whoosh_xfade | crossfade into shot 11 (workshop) | Before (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 100 | 23.000 | 690.0 | clink | a tool clinks on the bench | the (+-3) | -22 | -28.0 | -42.2 | -0.10 |
| 101 | 23.733 | 712.0 | clink | a tool clinks on the bench | preparators (+-1) | -22 | -28.0 | -42.2 | -0.10 |
| 102 | 24.667 | 740.0 | glue_bed (bed, integrated) | glue vat: simmer, then rolling boil from frame 754 | - | -27 | -27.0 | -41.2 | +0.30 |
| 103 | 25.133 | 754.0 | boil_up | the glue bubbles up | with (+1) | -11 | -17.0 | -31.2 | +0.30 |
| 104 | 25.767 | 773.0 | tongs | the tongs dip into the glue: plop | glue. (+6) | -17 | -23.0 | -37.2 | +0.30 |
| 105 | 26.333 | 790.0 | whoosh_xfade | crossfade into shot 13 (visitors) | In (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 106 | 26.400 | 792.0 | murmur | visitors murmur in front of the mounts | In (+-2) | -15 | -21.0 | -35.3 | +0.00 |
| 107 | 26.733 | 802.0 | ooh | visitors 'ooh' | the (+4) | -17 | -23.0 | -37.2 | +0.00 |
| 108 | 29.533 | 886.0 | crack | a crack runs along the mounted bone (frame 886, 'crumble') | to (+0) | -8 | -14.0 | -28.2 | +0.10 |
| 109 | 29.767 | 893.0 | crack_tick | the crack creeps on | crumble (+-4) | -16 | -22.0 | -36.2 | +0.10 |
| 110 | 29.967 | 899.0 | crack_tick | the crack creeps on | while (+1) | -16 | -22.0 | -36.2 | +0.10 |
| 111 | 31.267 | 938.0 | gasp | visitors gasp | on (+-4) | -13 | -19.0 | -33.2 | +0.00 |
| 112 | 31.333 | 940.0 | chunk_drop | a chunk breaks off the mount (kick frame 940): bone crack + heavy thud | their (+-4) | -3 | -9.0 | -23.2 | +0.10 |
| 113 | 31.667 | 950.0 | chunk_land | the chunk lands on the plinth (frame 950, cast.ts fall) and dust puffs | Luckily, (+4) | -10 | -16.0 | -30.2 | +0.10 |
| 114 | 35.433 | 1063.0 | reveal | the bone is cut open: soft low thump | still (+-2) | -15 | -21.0 | -35.2 | +0.00 |
| 115 | 35.533 | 1066.0 | sparkle | crystals inside the bone sparkle | inside (+2) | -11 | -17.0 | -31.2 | +0.00 |
| 116 | 35.633 | 1069.0 | twinkle | crystal twinkle | inside (+-1) | -19 | -25.0 | -39.2 | -0.08 |
| 117 | 35.733 | 1072.0 | twinkle | crystal twinkle | inside (+-4) | -19 | -25.0 | -39.2 | -0.12 |
| 118 | 35.833 | 1075.0 | twinkle | crystal twinkle | the (+1) | -19 | -25.0 | -39.2 | -0.09 |
| 119 | 36.433 | 1093.0 | freezer_hum (bed, integrated) | freezer hum and cold air | - | -33 | -33.0 | -47.2 | -0.20 |
| 120 | 36.700 | 1101.0 | bottle_lift | the bottle is lifted | bottle (+-1) | -21 | -27.0 | -41.2 | -0.30 |
| 121 | 37.433 | 1123.0 | bottle_clink | bottle goes into the freezer: glass clink | in (+-3) | -11 | -17.0 | -31.2 | -0.10 |
| 122 | 38.767 | 1163.0 | ice | water turns to ice: freezing crackle | to (+-3) | -12 | -18.0 | -32.2 | -0.10 |
| 123 | 39.400 | 1182.0 | bottle_crack | the bottle splits (kick frame 1182): glass crack + shards | more (+-2) | -4 | -9.5 | -23.7 | -0.10 |
| 124 | 39.800 | 1194.0 | whoosh_xfade | crossfade into shot 20 (damp) | In (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 125 | 42.633 | 1279.0 | crystal_creak | crystals grow and creak in the bone (frames 1279-1311) | crystals (+2) | -12 | -18.0 | -32.2 | +0.10 |
| 126 | 43.700 | 1311.0 | bone_apart | the bone is pushed apart (kick frame 1311) | bone (+-4) | -5 | -11.0 | -25.2 | +0.10 |
| 127 | 43.800 | 1314.0 | shards | crystal shards tinkle | apart. (+-1) | -17 | -23.0 | -37.2 | +0.20 |
| 128 | 44.500 | 1335.0 | mount_creak | the cracked mount creaks as the temperature swings | in (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 129 | 45.800 | 1374.0 | mount_creak | the cracked mount creaks as the temperature swings | also (+-4) | -15 | -21.0 | -35.2 | +0.00 |
| 130 | 47.067 | 1412.0 | rope | rope and pulley creak as the skull is lowered (frames 1412-1449) | The (+0) | -12 | -18.0 | -32.2 | -0.20 |
| 131 | 47.067 | 1412.0 | whoosh_xfade | crossfade into shot 23 (dismantle) | The (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 132 | 47.533 | 1426.0 | rope | pulley squeals | took (+-2) | -17 | -23.0 | -37.2 | -0.20 |
| 133 | 48.267 | 1448.0 | skull_down | the skull is set down | soaked (+3) | -15 | -21.0 | -35.2 | -0.20 |
| 134 | 48.367 | 1451.0 | slosh | liquid sloshes in the soaking tank | soaked (+0) | -17 | -23.0 | -37.2 | +0.40 |
| 135 | 48.567 | 1457.0 | pop | a bubble pops in the tank | the (+3) | -23 | -29.0 | -43.2 | +0.30 |
| 136 | 48.967 | 1469.0 | pop | a bubble pops in the tank | bones (+-4) | -23 | -29.0 | -43.2 | +0.50 |
| 137 | 49.367 | 1481.0 | slosh | tank slosh again | and (+5) | -19 | -25.0 | -39.2 | +0.40 |
| 138 | 49.400 | 1482.0 | pop | a bubble pops in the tank | and (+4) | -23 | -29.0 | -43.2 | +0.40 |
| 139 | 49.800 | 1494.0 | pop | a bubble pops in the tank | shellac, (+-3) | -23 | -29.0 | -43.2 | +0.30 |
| 140 | 50.800 | 1524.0 | glass_slide | glass cases slide down over the mounts and settle (frames 1524-1548) | glass (+4) | -10 | -16.0 | -30.2 | +0.00 |
| 141 | 51.667 | 1550.0 | glass_settle | the glass settles: soft ring | the (+-2) | -20 | -26.0 | -40.2 | +0.00 |
| 142 | 52.533 | 1576.0 | carry_step | crate carriers step (1 m/s) | In (+3) | -16 | -22.0 | -36.2 | -0.20 |
| 143 | 52.633 | 1579.0 | whoosh_xfade | crossfade into shot 26 (crates) | In (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 144 | 53.333 | 1600.0 | carry_step | crate carriers step (1 m/s) | the (+2) | -16 | -22.0 | -36.2 | -0.20 |
| 145 | 53.333 | 1600.0 | crate_thump | a crate is set down on the pile | the (+2) | -15 | -21.0 | -35.2 | -0.40 |
| 146 | 53.800 | 1614.0 | crate_thump | a crate is set down on the pile | sent (+0) | -14 | -20.0 | -34.2 | -0.40 |
| 147 | 54.067 | 1622.0 | stair | boots on the stairs down | the (+-2) | -17 | -23.0 | -37.2 | -0.50 |
| 148 | 54.133 | 1624.0 | carry_step | crate carriers step (1 m/s) | the (+-4) | -16 | -22.0 | -36.2 | -0.20 |
| 149 | 54.300 | 1629.0 | stair | boots on the stairs down | gold (+4) | -17 | -23.0 | -37.2 | -0.50 |
| 150 | 54.333 | 1630.0 | crate_thump | a crate is set down on the pile | gold (+3) | -14 | -20.0 | -34.2 | -0.40 |
| 151 | 54.467 | 1634.0 | bed_cellar (bed, integrated) | cellar: close damp drips, muffled distant thuds (frames 1640-1750) | - | -28 | -28.0 | -42.2 | +0.00 |
| 152 | 54.533 | 1636.0 | stair | boots on the stairs down | gold (+-3) | -17 | -23.0 | -37.2 | -0.50 |
| 153 | 54.667 | 1640.0 | whoosh_xfade | crossfade into shot 27 (cellar) | back (+-1) | -15 | -21.0 | -35.2 | +0.00 |
| 154 | 54.733 | 1642.0 | stair | steps down into the cellar | back (+-3) | -19 | -25.0 | -39.2 | +0.50 |
| 155 | 54.967 | 1649.0 | stair | steps down into the cellar | underground (+-4) | -20 | -26.0 | -40.2 | +0.50 |
| 156 | 55.200 | 1656.0 | stair | steps down into the cellar | to (+2) | -21 | -27.0 | -41.2 | +0.50 |
| 157 | 56.200 | 1686.0 | gasp | workers flinch | from (+1) | -15 | -21.0 | -35.2 | +0.00 |
| 158 | 56.233 | 1687.0 | bomb | a bomb thuds far above (kick frame 1687): deep boom, rubble | from (+0) | -3 | -9.0 | -23.2 | +0.00 |
| 159 | 56.233 | 1687.0 | bomb_swell | the air pressure swells before the bomb | from (+0) | -15 | -21.0 | -35.2 | +0.00 |
| 160 | 56.400 | 1692.0 | dust_patter | dust falls and patters | bombing. (+-3) | -19 | -25.0 | -39.2 | +0.00 |
| 161 | 57.267 | 1718.0 | big_drip | one big drip lands on the crate: plink | was (+-4) | -8 | -14.0 | -28.2 | -0.20 |
| 162 | 57.933 | 1738.0 | drip | another drip | the (+2) | -22 | -28.0 | -42.2 | -0.20 |
| 163 | 58.133 | 1744.0 | bed_hall (bed, integrated) | hall: large-room air, echoing footsteps (frames 1750-1806) | - | -31 | -31.0 | -45.2 | +0.00 |
| 164 | 58.300 | 1749.0 | drip | another drip | bones (+-3) | -25 | -31.0 | -45.2 | -0.20 |
| 165 | 58.333 | 1750.0 | whoosh_xfade | crossfade into shot 29 (return) | bones (+-4) | -15 | -21.0 | -35.2 | +0.00 |
| 166 | 58.400 | 1752.0 | carry_step | crates carried back upstairs (1.1 m/s) | back (+-1) | -16 | -22.0 | -36.2 | -0.47 |
| 167 | 58.933 | 1768.0 | crate_thump | a crate bumps on the stair edge | before (+-4) | -17 | -23.0 | -37.2 | -0.30 |
| 168 | 59.133 | 1774.0 | carry_step | crates carried back upstairs (1.1 m/s) | the (+-3) | -16 | -22.0 | -36.2 | -0.16 |
| 169 | 59.800 | 1794.0 | crate_thump | a crate bumps on the stair edge | - (+0) | -17 | -23.0 | -37.2 | -0.30 |
| 170 | 59.867 | 1796.0 | carry_step | crates carried back upstairs (1.1 m/s) | - (+0) | -16 | -22.0 | -36.2 | +0.16 |
