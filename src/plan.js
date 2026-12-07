// Everything a participant ID generates: the optional calibration, then the load phases, the visual sequence locked to
// the blocks and the n-back blocks, all on one clock from the start of the recording.

import { SESSION, NBACK } from "./config.js";
import { loadTimeline } from "./load.js";
import { visualTimeline } from "./visual.js";
import { nbackBlock } from "./nback.js";
import { preTimeline } from "./prelude.js";

/** The plan for `participant`. `options`: `{ calibration }` (on by default) and `{ mode }`, "vr" (default) or "screen". */
export function makePlan(participant, options = {}) {
  const opts = { calibration: options.calibration ?? true, mode: options.mode ?? "vr" };
  const pre = preTimeline(participant, { calibration: opts.calibration, mode: opts.mode });
  const off = pre.duration;
  const loadPhases = loadTimeline(participant);
  const visual = visualTimeline(participant, loadPhases, { mode: opts.mode });
  const items = SESSION.block / NBACK.soa;
  const blocks = loadPhases.filter((p) => p.kind === "block").map((p) => ({ ...p, ...nbackBlock(participant, p.block, p.level, items) }));

  // the load timeline and everything built on it starts after the prelude
  const shift = (o) => ({ ...o, start: o.start + off });
  return {
    participant, options: opts,
    pre: { duration: off, calibration: pre.calibration },
    phases: [...pre.phases, ...loadPhases.map(shift)],
    visual: { blocks: visual.blocks.map(shift), steps: [...pre.steps, ...visual.steps.map(shift)], pre: pre.steps },
    blocks: blocks.map(shift),
  };
}
