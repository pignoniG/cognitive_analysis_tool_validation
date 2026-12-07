// The visual sequence of Group Fields, locked to the load blocks.
//
// Every block is a 60 s gray-128 reference step, at a seeded position, among five 30 s field steps. Each load level has
// one grayscale block (five of the eight gray levels) and one colour block (the set's gray and four of the six hues at
// its luminance); which of its two blocks is which is drawn per level. The three colour blocks use the dim set, the
// bright set and either one again. Everything outside the blocks is gray 128, one step per phase. All of it is drawn at
// random from the participant ID, so the conditions are balanced only on average over participants.
//
// A step is `{ segment, step, type, variant, start, duration, field, target, colour, scene, change, block, level,
// settle }`: `segment` is the block number (0 outside the blocks), `type` is constant (outside the blocks), reference,
// gray, colour or gaze_check, `variant` the block's kind (grayscale, or the colour set), `settle` the seconds at the
// step's start that the analysis leaves out (null outside the blocks).

import { VISUAL, GAZE_CHECK } from "./config.js";
import { stream, shuffle, pick } from "./rng.js";
import { gray, COLOUR_SETS } from "./colour.js";
import { gazePlaces } from "./prelude.js";

/** The visual kind of every block: `[{ block, level, kind: "grayscale" | "colour", set }]`, in block order. */
export function blockKinds(seed, blocks, cfg = VISUAL) {
  const rng = stream(seed, "visual", "kinds");
  const levels = [...new Set(blocks.map((b) => b.level))].sort();
  // per level, whether its first block is the grayscale one
  const grayFirst = Object.fromEntries(levels.map((l) => [l, rng() < 0.5]));
  const seen = {};
  const kinds = blocks.map((b) => {
    const first = !seen[b.level];
    seen[b.level] = true;
    return { block: b.block, level: b.level, kind: first === grayFirst[b.level] ? "grayscale" : "colour", set: null };
  });
  const colourBlocks = kinds.filter((k) => k.kind === "colour");
  const sets = [...cfg.colour.sets];
  while (sets.length < colourBlocks.length) sets.push(pick(cfg.colour.sets, rng));
  shuffle(sets, rng).forEach((s, i) => { if (colourBlocks[i]) colourBlocks[i].set = s; });
  return kinds;
}

/** The steps of one block, times from its start: the reference at a seeded position among the field steps. */
export function blockSteps(seed, { block, level, kind, set }, cfg = VISUAL) {
  const rng = stream(seed, "visual", block);
  const n = cfg.step.count;
  const fields = kind === "grayscale"
    ? shuffle(cfg.grays, rng).slice(0, n).map((v) => ({ type: "gray", field: gray(v), colour: `Gray ${v}` }))
    : shuffle(["gray", ...shuffle(cfg.colour.hues, rng).slice(0, cfg.colour.perBlock)], rng)
      .map((h) => ({ type: "colour", field: [...COLOUR_SETS[set].colours[h]], colour: h }));
  const refAt = Math.floor(rng() * (n + 1));
  const ref = { type: "reference", field: gray(cfg.reference.level), colour: `Gray ${cfg.reference.level} (reference)` };
  const order = [...fields.slice(0, refAt), ref, ...fields.slice(refAt)];
  let t = 0;
  return {
    reference: refAt + 1,
    steps: order.map((s, i) => {
      const duration = s.type === "reference" ? cfg.reference.duration : cfg.step.duration;
      const st = { segment: block, step: i + 1, type: s.type, variant: kind === "grayscale" ? "grayscale" : set, start: t, duration,
        field: s.field, target: null, colour: s.colour, scene: null, change: i ? "field" : "onset", block, level,
        settle: s.type === "reference" ? cfg.reference.settle : cfg.step.settle };
      t += duration;
      return st;
    }),
  };
}

/**
 * The visual sequence for `seed` over the load `phases` (times from the start of the baseline): `{ blocks, steps }`.
 * `blocks` gives each block's kind, set, reference position and steps; `steps` cover the phases back to back. `mode`
 * ("vr" or "screen") places the gaze check's points.
 */
export function visualTimeline(seed, phases, { mode = "vr" } = {}, cfg = VISUAL, gc = GAZE_CHECK) {
  const kinds = blockKinds(seed, phases.filter((p) => p.kind === "block"), cfg);
  const blocks = [], steps = [];
  const idle = gray(cfg.idle);
  const constant = (p, extra = {}) => ({ segment: 0, step: 1, type: "constant", variant: null, start: p.start, duration: p.duration,
    field: idle, target: null, colour: p.label, scene: null, change: "onset", block: p.block ?? null, level: p.level ?? null, settle: null, ...extra });
  for (const p of phases) {
    if (p.kind === "block") {
      if (p.duration !== cfg.reference.duration + cfg.step.count * cfg.step.duration) {
        throw new Error(`Block ${p.block} lasts ${p.duration} s, not the reference and ${cfg.step.count} steps`);
      }
      const k = kinds.find((x) => x.block === p.block);
      const b = blockSteps(seed, k, cfg);
      blocks.push({ ...k, start: p.start, reference_position: b.reference, steps: b.steps.map((s) => s.colour) });
      steps.push(...b.steps.map((s) => ({ ...s, start: s.start + p.start })));
    } else if (p.kind === "gaze") {
      // the second gaze check: the tone and its gray, then the places
      let at = p.start + gc.cueSeconds;
      steps.push(constant(p, { type: "gaze_check", duration: gc.cueSeconds, colour: "Gaze check cue (tone)", change: "gaze", cue: true }));
      gazePlaces(mode, gc).forEach((gaze, i) => {
        steps.push(constant(p, { type: "gaze_check", step: i + 2, start: at, duration: gc.seconds, colour: `Gaze target ${i + 1}`, change: "gaze", gaze }));
        at += gc.seconds;
      });
    } else steps.push(constant(p));
  }
  return { blocks, steps };
}
