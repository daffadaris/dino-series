# Picture timeline of "The Dinosaurs That Came With Fool's Gold", READ from dino-series/src/video/bernissart/story.ts
# (shots, XFADE, FLASH_AT, EV story events, KICKS). Every sound lands on the picture frame (frame / 30 s); the voice word
# follows 0-3 frames later where the line says it.
import math
import os
import re
import json

FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                       # episodes/ep04-bernissart-cartoon
REPO = os.path.dirname(os.path.dirname(ROOT))      # dino-series
STORY = os.path.join(REPO, "src", "video", "spike", "story.ts")
fr = lambda f: f / FPS

_src = open(STORY, encoding="utf-8").read()
TOTAL = int(re.search(r"export const TOTAL = (\d+)", _src).group(1))
DUR = TOTAL / FPS
FLASH_F = int(re.search(r"export const FLASH_AT = (\d+)", _src).group(1))
FLASH = fr(FLASH_F)

# story events: name -> frame (or [a, b])
_ev = re.search(r"export const EV = \{(.*?)\n\};", _src, re.S).group(1)
EV = {}
for k, v in re.findall(r"(\w+): (\[\d+, \d+\]|\d+)", _ev):
    v = v.split(" as ")[0].strip()
    EV[k] = json.loads(v) if v.startswith("[") else int(v)

# impact kicks: [[EV.x / FPS, gain], ...] -> (seconds, gain)
_e = lambda n: EV[n[:-3]][int(n[-2])] if n.endswith("]") else EV[n]
KICKS = [(_e(n) / FPS, float(g)) for n, g in re.findall(r"\[EV\.(\w+(?:\[\d\])?) / FPS, (\d+\.?\d*)\]", re.search(r"const KICKS[^=]*=\s*(\[.*?\]);", _src, re.S).group(1))]

# shots: id -> (first frame, end frame, place, crowd name, crossfade frames or 0)
SHOTS = {}
for i, m in enumerate(re.finditer(r'\n  S\((\d+), (\d+), "(\w+)", ()"(\w+)"[\s\S]*?(?=\n  S\(|\n\];)', _src), 1):
    line = m.group(0)
    x = re.search(r"[{ ,]x: (\d+)", line)
    SHOTS[i] = (int(m.group(1)), int(m.group(2)), m.group(3), m.group(5), int(x.group(1)) if x else 0)
XFADE = {i: s[4] for i, s in SHOTS.items() if s[4]}
assert SHOTS[len(SHOTS)][1] == TOTAL and KICKS, (len(SHOTS), TOTAL)
KICK_FRAMES = [round(t * FPS) for t, _ in KICKS]


def shot_t(i):
    a, b = SHOTS[i][:2]
    return fr(a), fr(b)


def shot_by_name(name):
    return [i for i, s in SHOTS.items() if s[3] == name][0]


def sf(name):
    """first frame of the shot whose crowd name is `name`"""
    return SHOTS[shot_by_name(name)][0]


def words(path):
    out = []
    for w in json.load(open(path, encoding="utf-8")):
        out.append({"w": w["word"], "s": float(w["start"]), "e": float(w["end"]), "sf": int(w["startFrame"])})
    return out


def next_word(frame, W):
    """(word, frames until it starts) for the first word starting at or after frame - 4"""
    for w in W:
        if w["sf"] >= frame - 4:
            return w["w"], w["sf"] - frame
    return "-", 0


def drip_times(f0, f1, rate, seed):
    """deterministic drip times (frames) at ~rate per second"""
    import numpy as np
    r = np.random.default_rng(seed)
    t, out = fr(f0), []
    while True:
        t += r.exponential(1 / rate)
        if t >= fr(f1):
            return out
        out.append(round(t * FPS))
