# Handover (2026-11-30)

## Latest: ep05 "The Spike That Fit the Wound" (done, on Drive, not yet reviewed by the user)
- Rule (user 2026-11-30): dino shorts show LIVE dinosaurs, not fossil stories. Render on the user's machine; reuse assets.
- Final `out/spike/final.mp4` (58.6 s). Code `src/video/spike/` (comp `SpikeShort`); reusable `src/video/kit/` (dinos.ts STEGO/ALLO, jurassic.ts, engine copies) and `audio_kit/`. Episode `episodes/ep05-stegosaurus-spike-cartoon/` (SCRIPT, FACTCHECK, NOTES with the log and weak spots).
- Next episode: copy `src/video/spike/`, import kit; new species need new DinoSpec entries in kit/dinos.ts. Remaining live-dino pitches: Triceratops vs T. rex healed horn, Pachycephalosaurus headbutts, Zuul club fights.


## Where things stand
- **Ep04 "The Dinosaurs That Came With Fool's Gold" is done and on Drive.** It is the first dino episode made with the
  cartoon-3d-short skill (Bernissart Iguanodons, 1878-1940).
  - The final is `out/bernissart/final.mp4`: 1440x2560, 1806 frames, 60.2 s, with one-word captions.
  - Audio: -14.4 LUFS, -0.9 dBFS peak.
  - QA clean. The pops at 97, 399, 487, 544, 941-947 and 1313 are planned impacts or the first frames of crossfades.
  - Drive: `Dino-series/ep04-bernissart-cartoon/` holds the mp4, `caption.txt` and `tiktok-post.md`. Local copies
    are in `out/ep04-bernissart-cartoon/`.
- **The user has not yet reviewed** the full video, the caption or the TikTok pack. The pack's pinned comment says
  the mounts are "still on show in Brussels, behind glass", which is not sourced.
- Rules picked for dino cartoon shorts (user, 2026-11-29): the skill's rules, so English, one deadpan Charon
  narrator at ~4 words/s with pauses cut. Codex writes the scripts using the humanizer rules; Antigravity fact-checks them.
  The user then said to skip the half-res draft and go straight to the final.

## Files
- Code: `src/video/bernissart/` (copied from `../shorts/src/videos/pisa/`), composition `BernissartShort` in
  `src/video/Root.tsx`.
  - `story.ts`: 29 shots, the 4 sets at their PLACE offsets, the EV event frames, KICKS and the camera keys.
  - `sets.ts`, `world.ts`, `build.ts`, `lights.ts` (presets `lamp` and `hall`) and `grade.ts`: the world.
  - `cast.ts`, `toon.ts` and `fx2d.ts`: characters, the Iguanodon skeleton card (`fxIguanodon`) and the effect cards.
  - `words.json` holds the hand-fixed caption timings (numerals as captions).
- Episode: `episodes/ep04-bernissart-cartoon/`
  - Script and checks: `SCRIPT.md` (v2, approved), `SCRIPT_v1.md`, `FACTCHECK.md`.
  - Notes: `NOTES.md` is the step-by-step log.
  - Voice: `voice/` (raw `voice.wav`, `script.txt`, `prepped/`).
  - Audio: `audio/` (`timeline.py` parses story.ts; `sfx.py`, `sfx_bern.py`, `music.py`, `mix.py`, `mix.wav`, `cues.md`).
- Renders: `out/bernissart/` (`video.mp4` is picture only, plus `final.mp4`, `preview_720p.mp4`, `qa/`, the
  `s1`-`s3` still rounds and `render.log`).
- Added deps: `@react-three/postprocessing@3.0.4` and `postprocessing@6.39.6` (exact pins). Added scripts:
  `scripts/bridge-stills.mjs` (defaults to `BernissartShort`), `short_qa.py` and `sbs_sheet.py`. `out/bin/ffmpeg.exe` is a full ffmpeg.

## Commands
```bash
# stills (half size)
REMOTION_TMP="D:/remotion-tmp" node scripts/bridge-stills.mjs out/bernissart/x_ 100,400 0.5
# final render (~12 min)
TEMP=D:/remotion-tmp TMP=D:/remotion-tmp npx remotion render src/video/index.ts BernissartShort out/bernissart/video.mp4 --codec h264 --crf 16 --scale=1.3333333333333333 --timeout=240000
# remix (~20 s; delete audio/_cache/bern_sfx.npy after changing sfx cues) and mux
cd episodes/ep04-bernissart-cartoon/audio && python mix.py
out/bin/ffmpeg.exe -y -i out/bernissart/video.mp4 -i episodes/ep04-bernissart-cartoon/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy \
  -af "alimiter=limit=0.708:level=false:attack=1:release=50" -c:a aac -b:a 320k -movflags +faststart out/bernissart/final.mp4
# QA
PATH="$(pwd)/out/bin:$(pwd)/node_modules/@remotion/compositor-win32-x64-msvc:$PATH" python scripts/short_qa.py out/bernissart/final.mp4 out/bernissart/qa out/bernissart/shots.json
```
- Drive upload goes through `~/.gemini/config/plugins/gdrive/skills/gdrive/scripts/gdrive.cmd`, run from PowerShell
  (`mutate mkdir --parent <id>`, `mutate upload <file> --parent <id>`). Uploads often hit a per-minute quota 403, so retry
  after ~45 s. The Dino-series folder ID is `1_EOKwKdKBnR22s9XJv74Qvzgk-y9KE0m`.

## Known gaps
- No stills were rendered after the last fix round, which covered the bottle crack, the drip landing on the crate and
  the per-World palette during crossfades. They are only checked in the final video: look at ~0:31, ~0:39 and ~0:57.
- The skill's Opus max look audit was skipped.
- Codex finding not fixed: composer passes aren't disposed when a crossfade canvas unmounts (inherited from Pisa;
  the render completed fine).
- The very first draft render died mid-run while agents were editing files. A later run reached 1575/1806 with no
  errors, so it was probably the edit race. Don't edit source while a render is bundling.
- `D:/remotion-tmp` holds 7 old bundle folders. Ask the user before deleting them.

## Possible next steps
- Have the user watch `final.mp4` and approve the caption and TikTok pack.
- (superseded, see Latest) For the next dino cartoon short, copy `src/video/bernissart/` and make a new `episodes/ep0N-*` folder. The other
  two pitches from Codex were "The Dinosaur That Wore the Wrong Head" (the Carnegie Apatosaurus) and "The Footprints a
  Digger Felt" (Dewars Farm Quarry); see `episodes/_cartoon-pitches.md`.
