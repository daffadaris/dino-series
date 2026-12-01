// Shared with ep05: kit/jurassic.ts builds its plants with spike/build's Batch and lam cache, so the sets and the world must use
// the very same module (a copy would give a second material cache: jWater etc. would not be the materials in the scene).
export * from "../spike/build";
