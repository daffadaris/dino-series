# Episode 03: Spinosaurus — The Dinosaur Science Keeps Rewriting ("show what you say")

- **Format:** 1080×1920, 30 fps, ~73.5 s total (69.48 s VO / 2085 frames across 13 turns, 182 words at 2.62 wps: `prep:voice --max-pause 0.40 --keep-gap 0.24 --tempo 1.08`; 30-frame lead-in, 90-frame tail with a closing beat).
- **Cast:** Skeptic (Puck), Paleontologist (Charon), *Spinosaurus aegyptiacus*, *Tyrannosaurus rex* (brief scale cameo only — explicitly labelled `SIZE COMPARISON ONLY`, never one ecosystem).
- **Assets:**
  - Ready in `public/sprites/`: `skeptic/*`, `paleontologist/*`, `trex/*`, `scenery/any-habitat-*.png`.
  - Ready to export via `src/sprites.py`: `svg/styles/spinosaurus-explainer.svg` (add `"spinosaurus": ("spn", "arm", POSES)` + signature move `"strike"` to `src/sprites.py`) and Bahariya cards (`bahariya-tidal-mud-bank`, `bahariya-weichselia-fern` from `svg/scenery/`).
- **Two places:** the Bahariya tidal riverbank (`x ~0`) and the scale / fossil note spot (`x 12–17`). Camera glides within each place; cut only when changing place. Bright coastal daylight, warming to late afternoon from line 9. No night.
- **Script:** [voiceover.txt](voiceover.txt) / [voiceover-gemini.json](voiceover-gemini.json).

---

## Beat Sheet

| # | Line | Shot (show what you say) | Pose / Badge / SFX |
|---|---|---|---|
| 1 | SKP: Spinosaurus? Easy. Just a bigger T. rex with a sail. | Wide Bahariya tidal riverbank (*Weichselia* ferns, mud bank), Spinosaurus behind, Skeptic in front; slow push, glide to Skeptic medium on "Easy" | SKP `point` → `smug`; SPN `default`; `whoosh`, `pop` |
| 2 | PAL: Not even close. First, they lived about thirty million years apart. Second, scientists keep rewriting what it even looked like. | Glide to Paleontologist; cut to Scale spot on "First" with timeline gap badge as a brief T. rex cutout slides out; glide back to Paleontologist on "Second" | PAL `smug` → `eureka`; badges `30 MYA APART`, `CONSTANT REDESIGN`; `paper-snap`, `pop` |
| 3 | SKP: Wait—why? Don't we have a skeleton? | Skeptic medium close-up, startled recoil | SKP `surprised` + recoil; `pop` |
| 4 | PAL: The first one was destroyed in nineteen forty-four. Newer North African fossils changed everything. About fourteen meters—longer than T. rex—but look at that head. | Paleontologist at Scale spot; on "fourteen meters", Spinosaurus and T. rex stand side-by-side on a common ground line (explicitly labelled scale-only); T. rex fades out and camera pushes tight onto Spinosaurus's skull on "head" | PAL `sad` → `default`; badges `1944: HOLOTYPE LOST`, `~14 m vs 12 m`, `SIZE COMPARISON ONLY`; `paper-snap`, `stomp-thud`, `whoosh` |
| 5 | SKP: Hold on... that's a crocodile snout. | Cut to Bahariya riverbank: Skeptic leans in next to Spinosaurus's elongated snout, squinting | SKP `surprised`; badge `1.6 m SKULL`; `pop` |
| 6 | PAL: Long, narrow jaws, straight cone-shaped teeth for gripping fish, nostrils set back, and sail spines over one-and-a-half meters tall. | Smooth lateral glide from snout to sail: Spinosaurus opens jaws on "teeth", callout rings hit conical teeth and rear nostrils, camera glides up the tall dorsal sail on "sail spines" | SPN `mouth` → `default`; badges `CONICAL TEETH`, `REAR NOSTRILS`, `1.65 m+ SPINES`; `shing`, `pop` |
| 7 | SKP: Whoa—giant river monster! So it chased fish underwater? | Wide two-shot: Skeptic hops excitedly pointing at Spinosaurus | SKP `happy` → `point` + hop; SPN `walk`; `whoosh`, `pop` |
| 8 | PAL: That's the debate. Its hind legs were weirdly short—some argued it walked on all fours, though newer models balance it on two. | Camera glides down to Spinosaurus's short hind legs; quick forward-pitch callout on "all fours", then upright bipedal balance over the hips on "on two" | PAL `default`; badges `SHORT HIND LEGS`, `2014: QUADRUPED?` → `2022: BIPED`; `paper-snap`, `stomp-thud` |
| 9 | PAL: Then in twenty-twenty, researchers found the tail... tall spines top and bottom, shaped like a paddle. | Lighting warms toward late afternoon; camera glides back along the deep, laterally compressed paddle tail with callout lines along neural spines and chevrons | SPN `smug`; badges `2020 FIND`, `PADDLE TAIL`; `shing`, `whoosh` |
| 10 | SKP: Boom! Case closed! Underwater shark-dino! | Low, close energetic shot on Skeptic jumping in triumph | SKP `happy` + hop; badge `SHARK-DINO?!`; `pop` |
| 11 | PAL: Not quite. Other studies say it likely wasn't a fast swimmer—more like a giant heron, wading the shallows and snapping up fish. | Glide to Paleontologist, then pull out to wide riverbank framing Spinosaurus towering over the tidal bank; on "snapping up fish", Spinosaurus triggers its signature fish-strike move | PAL `smug`; SPN `default` → `strike`; badge `WADING HERON?`; `paper-snap`, `jaw-crunch` + shake |
| 12 | SKP: Wait... so river shark, or giant wading bird? | Skeptic medium close, utterly exasperated | SKP `sad` → `surprised`; badge `SWIMMER vs WADER`; `pop` |
| 13 | PAL: Honestly? Check back next year. Spinosaurus never stays still. | Golden late-afternoon wide pull-back: Paleontologist chuckles; on the closing beat after "stays still", Spinosaurus lunges one more sudden strike toward the bank and Skeptic recoils | PAL `happy`; SKP `scared` + recoil; SPN `strike`; badge `DEBATE: STILL OPEN`; `jaw-crunch`, `stomp-thud` + shake |

---

## Sources & Scientific Guardrails

Follows `RESEARCH_GUIDE.md` ("Spinosaurus aegyptiacus") and `README.md`:

| Claim in the script | Source & Evidence Note |
|---|---|
| ~30 million years apart from *T. rex* | *Spinosaurus aegyptiacus*: ~99–93.5 Ma (North Africa, Bahariya & Kem Kem); *T. rex*: 68–66 Ma (Western North America). Never shown as one shared ecosystem; scale cameo explicitly labelled `SIZE COMPARISON ONLY`. |
| First skeleton destroyed in 1944 | Holotype BSP 1912 VIII 19 (Stromer, Egypt), destroyed in Munich in April 1944 (`src/sp_spinosaurus.py`, NHM). |
| ~14 m long, longer than *T. rex* (12 m), ~1.6 m skull | NHM Dino Directory (~14 m); Sereno et al. 2022 (just under 14 m); Hendrickx et al. 2016 (~1.6 m skull). Composite length estimate, hedged as "about fourteen meters". |
| Long narrow jaws, straight conical teeth for gripping fish, rear nostrils, sail spines >1.5 m | `RESEARCH_GUIDE.md` & NHM: spines at least 1.65 m (sail ~1.5–1.6 m above back). Script cites the preserved spines rather than presenting the reconstructed soft-tissue sail outline or colour as fact. |
| Short hind legs; quadruped (2014) vs biped (2022) debate | Ibrahim et al. 2014 (quadrupedal hypothesis) vs Sereno et al. 2022 (*eLife*, bipedal balance over hips). Working visual stance is land biped, presented explicitly as debated. |
| 2020 paddle-like tail from tall spines and chevrons | Ibrahim et al. 2020 (*Nature*, neotype FSAC-KK 11888). |
| Underwater swimmer vs wading heron debate | Ibrahim et al. 2020 vs Hone & Holtz 2021 and Sereno et al. 2022 (*Spinosaurus is not an aquatic dinosaur*). Hedged with "likely". |

**Deliberately omitted:** any single adult mass (estimates remain highly uncertain), any swimming speed or pursuit-diving claim stated as fact, sail colour as fact, and the scimitar crest of *S. mirabilis* (2026).

---

## TikTok Upload Pack Ideas

### Caption Options
- **Curiosity / Patch-Notes Hook (Recommended):** Spinosaurus is the only dinosaur that keeps getting patch notes every few years 😭 Croc snout, short legs, paddle tail… and scientists STILL can't agree if it swam like a shark or waded like a giant heron. 🦖🌊 #spinosaurus #dinosaurs #paleontology #dino #sciencefacts #edutok #fyp
- **Debate Bait (Comments):** Team Underwater River Monster 🦈 vs. Team 14-Meter Giant Heron 🦩 — which Spinosaurus redesign are you backing? 👇🦖

### Cover Text Ideas
- `THE DINO SCIENCE KEEPS REWRITING`
- `SHARK-DINO OR GIANT HERON?!`
- `SPINOSAURUS NEVER STAYS STILL 🦖`

### Pinned Comment
> Be honest: if a new Spinosaurus fossil drops tomorrow, what's the next plot twist? Wings? 😭👇 (Drop your pick: Team Swimmer or Team Wader!)
