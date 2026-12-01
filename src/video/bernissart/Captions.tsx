import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import WORDS from "./words.json";

// Reference caption style (references/STYLE_BIBLE.md, reports/textures.md): one word at a time, white bold sans with a
// thin black outline, centred at ~70 % of the frame height, hard swap on each word.
const FONT = "https://fonts.googleapis.com/css2?family=Poppins:wght@800&display=block";
const words = (WORDS as { word: string; startFrame: number; endFrame: number }[]).filter((w) => w.word.trim());

function useCaptionFont() {
  const [handle] = useState(() => delayRender("Loading caption font"));
  useEffect(() => {
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONT });
    document.head.appendChild(link);
    link.onload = () => document.fonts.load('800 84px "Poppins"').then(() => continueRender(handle), () => continueRender(handle));
    link.onerror = () => continueRender(handle); // offline: fall back to a system sans rather than hang the render
  }, [handle]);
}

// The word stays up until the next word starts (no blank flicker between words); hidden after a long pause (> 0.5 s).
export function wordAt(f: number): string | null {
  let i = -1;
  for (let k = 0; k < words.length && words[k].startFrame <= f; k++) i = k;
  if (i < 0) return null;
  const w = words[i];
  const next = words[i + 1];
  const until = next ? Math.min(next.startFrame, w.endFrame + 15) : w.endFrame + 6;
  return f < until ? w.word.replace(/[.,!?;:"]+$/g, "").replace(/^"/, "") : null;
}

export const Captions: React.FC = () => {
  useCaptionFont();
  const word = wordAt(useCurrentFrame());
  if (!word) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{
        position: "absolute", top: 1344, transform: "translateY(-50%)", maxWidth: 960, textAlign: "center",
        font: '800 84px/1.1 "Poppins", "Arial Black", sans-serif', color: "#ffffff",
        WebkitTextStroke: "10px #111111", paintOrder: "stroke fill", whiteSpace: "nowrap",
      }}>{word}</div>
    </AbsoluteFill>
  );
};
