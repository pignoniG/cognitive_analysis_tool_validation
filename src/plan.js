// Everything a participant ID generates: the optional calibration, then the load phases, the visual sequence locked to
// the blocks and the n-back blocks, all on one clock from the start of the recording.

import { SESSION, NBACK, TEXT } from "./config.js";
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
  const steps = withTexts(visual.steps, loadPhases, blocks, { calibration: !!pre.calibration });
  return {
    participant, options: opts,
    pre: { duration: off, calibration: pre.calibration },
    phases: [...pre.phases, ...loadPhases.map(shift)],
    visual: { blocks: visual.blocks.map(shift), steps: [...pre.steps, ...steps.map(shift)], pre: pre.steps },
    blocks: blocks.map(shift),
  };
}

/**
 * The texts on the load phases' gray (src/texts.js): `text` is the text's id and `textArgs` its placeholders. The
 * instructions and the rests carry theirs over the whole phase, as does the gaze check's announcement. The baseline
 * (after the calibration) and the final rest carry theirs only over their first TEXT.endSeconds, a step of its own
 * (the same gray) logged as "Baseline (calibration end message)" and "Final rest (text)", so the rest of each stays a
 * plain gray.
 */
function withTexts(steps, phases, blocks, { calibration }, cfg = TEXT) {
  const count = blocks.length;
  const out = [];
  for (const s of steps) {
    const p = s.type === "constant" ? phases.find((x) => x.label === s.colour && x.start === s.start) : null;
    if (p?.kind === "instruction") {
      const digit = blocks.find((b) => b.block === p.block)?.targetDigit ?? null;
      out.push({ ...s, text: "instruction", textArgs: { block: p.block, blocks: count, level: p.level, digit } });
    } else if (p?.kind === "rest") {
      const done = blocks.filter((b) => b.start + b.duration <= p.start).length;
      out.push({ ...s, text: "block_end", textArgs: { block: done, blocks: count } });
    } else if (p?.kind === "gaze_intro") {
      out.push({ ...s, text: "gaze_intro" });
    } else if ((p?.kind === "baseline" && calibration) || p?.kind === "final") {
      if (s.duration <= cfg.endSeconds) { out.push(s); continue; }
      const [text, label] = p.kind === "baseline" ? ["calibration_end", "Baseline (calibration end message)"] : ["final_rest", "Final rest (text)"];
      out.push({ ...s, duration: cfg.endSeconds, colour: label, text },
        { ...s, step: 2, start: s.start + cfg.endSeconds, duration: s.duration - cfg.endSeconds, change: "text off" });
    } else out.push(s);
  }
  return out;
}
